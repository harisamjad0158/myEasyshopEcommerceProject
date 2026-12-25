import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  connect: vi.fn(),
  isAuthenticated: vi.fn(),
  start: vi.fn(),
  complete: vi.fn(),
  cancel: vi.fn(),
}));

vi.mock('@/lib/db', () => ({ default: mocks.connect }));
vi.mock('@/lib/auth/utils', () => ({
  isAuthenticated: mocks.isAuthenticated,
  requireAuth: async (request: NextRequest) => {
    const auth = await mocks.isAuthenticated(request);
    if (!auth) throw new Error('Authentication required');
    return auth;
  },
}));
vi.mock('@/lib/payments/order-payments', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/payments/order-payments')>();
  return {
    ...actual,
    startPayPalPayment: mocks.start,
    completePayPalPayment: mocks.complete,
    cancelPayPalPayment: mocks.cancel,
  };
});

import { GET as statusGET } from '@/app/api/payments/paypal/status/route';
import { POST as createPOST } from '@/app/api/payments/paypal/create/route';
import { GET as returnGET } from '@/app/api/payments/paypal/return/route';
import { GET as cancelGET } from '@/app/api/payments/paypal/cancel/route';
import { PaymentError } from '@/lib/payments/order-payments';
import { PayPalError } from '@/lib/payments/paypal';

const USER = { userId: '65f0c0ffee0000000000aaaa' };
const ORDER = '65f0c0ffee0000000000abcd';
const BASE = 'http://127.0.0.1:3100';

const createRequest = (body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest(`${BASE}/api/payments/paypal/create`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: BASE, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

beforeEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.stubEnv('APP_URL', BASE);
  mocks.isAuthenticated.mockResolvedValue(USER);
});

describe('GET /api/payments/paypal/status', () => {
  it('reports disabled without credentials and never returns secrets', async () => {
    vi.stubEnv('PAYPAL_CLIENT_ID', '');
    vi.stubEnv('PAYPAL_CLIENT_SECRET', '');
    const res = statusGET();
    expect(await res.json()).toEqual({ enabled: false, environment: null });
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('reports enabled when configured', async () => {
    vi.stubEnv('PAYPAL_CLIENT_ID', 'client-id-value');
    vi.stubEnv('PAYPAL_CLIENT_SECRET', 'client-secret-value');
    const res = statusGET();
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ enabled: true, environment: 'sandbox' });
    expect(text).not.toContain('client-id-value');
    expect(text).not.toContain('client-secret-value');
  });
});

describe('POST /api/payments/paypal/create', () => {
  it('returns the approval URL for the signed-in user', async () => {
    mocks.start.mockResolvedValue('https://www.sandbox.paypal.com/checkoutnow?token=X');
    const res = await createPOST(createRequest({ orderId: ORDER }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ approveUrl: 'https://www.sandbox.paypal.com/checkoutnow?token=X' });
    expect(mocks.start).toHaveBeenCalledWith(USER.userId, ORDER);
  });

  it('requires JSON, the same origin, a session and a valid order id', async () => {
    expect((await createPOST(createRequest({ orderId: ORDER }, { 'content-type': 'text/plain' }))).status).toBe(415);
    expect((await createPOST(createRequest({ orderId: ORDER }, { origin: 'https://evil.example' }))).status).toBe(403);
    expect((await createPOST(createRequest({ orderId: 'not-an-id' }))).status).toBe(400);
    expect((await createPOST(createRequest({ orderId: ORDER, total: 1 }))).status).toBe(400);
    expect((await createPOST(createRequest('{bad'))).status).toBe(400);
    mocks.isAuthenticated.mockResolvedValue(null);
    expect((await createPOST(createRequest({ orderId: ORDER }))).status).toBe(401);
    expect(mocks.start).not.toHaveBeenCalled();
  });

  it('maps payment and PayPal errors without leaking details', async () => {
    mocks.start.mockRejectedValue(new PaymentError('Order not found', 404));
    expect((await createPOST(createRequest({ orderId: ORDER }))).status).toBe(404);
    mocks.start.mockRejectedValue(new PayPalError('paypal_auth_failed'));
    const res = await createPOST(createRequest({ orderId: ORDER }));
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain('paypal_auth_failed');
  });
});

describe('GET /api/payments/paypal/return and cancel', () => {
  const get = (path: string) => new NextRequest(`${BASE}${path}`);

  it.each([
    ['paid', `/checkout/success?payment=paypal&order=${ORDER}`],
    ['already_paid', `/checkout/success?payment=paypal&order=${ORDER}`],
    ['declined', '/checkout?payment=declined'],
    ['review', '/checkout?payment=review'],
    ['retry', '/checkout?payment=retry'],
  ])('redirects %s to %s', async (outcome, location) => {
    mocks.complete.mockResolvedValue(outcome);
    const res = await returnGET(get(`/api/payments/paypal/return?order=${ORDER}&token=X&PayerID=Y`));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe(location);
    expect(mocks.complete).toHaveBeenCalledWith(USER.userId, ORDER);
  });

  it('sends signed-out buyers to login and back', async () => {
    mocks.isAuthenticated.mockResolvedValue(null);
    const res = await returnGET(get(`/api/payments/paypal/return?order=${ORDER}`));
    expect(res.headers.get('location')).toBe(
      `/login?redirect=${encodeURIComponent(`/api/payments/paypal/return?order=${ORDER}`)}`,
    );
    expect(mocks.complete).not.toHaveBeenCalled();
  });

  it('rejects an invalid order id without touching the database', async () => {
    const res = await returnGET(get('/api/payments/paypal/return?order=%24ne'));
    expect(res.headers.get('location')).toBe('/checkout?payment=invalid');
    expect(mocks.connect).not.toHaveBeenCalled();
  });

  it('cancels the buyer’s own order', async () => {
    const res = await cancelGET(get(`/api/payments/paypal/cancel?order=${ORDER}`));
    expect(res.headers.get('location')).toBe('/checkout?payment=cancelled');
    expect(mocks.cancel).toHaveBeenCalledWith(USER.userId, ORDER);
  });

  it('reports a failure without exposing it', async () => {
    mocks.cancel.mockRejectedValue(new PaymentError('Order is already paid', 409));
    const res = await cancelGET(get(`/api/payments/paypal/cancel?order=${ORDER}`));
    expect(res.headers.get('location')).toBe('/checkout?payment=error');
  });
});
