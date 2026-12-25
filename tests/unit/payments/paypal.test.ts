import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  PayPalError,
  appBaseUrl,
  buildCreateOrderBody,
  capturePayPalOrder,
  createPayPalOrder,
  getAccessToken,
  getPayPalConfig,
  isPayPalUrl,
  readCapture,
  resetPayPalTokenCache,
  toPayPalAmount,
  verifyCapture,
  type PayPalConfig,
} from '@/lib/payments/paypal';

const CONFIG: PayPalConfig = {
  clientId: 'client-id',
  clientSecret: 'client-secret',
  environment: 'sandbox',
  baseUrl: 'https://api-m.sandbox.paypal.com',
};
const ORDER_ID = '65f0c0ffee0000000000abcd';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const tokenResponse = () => json({ access_token: 'access-token', expires_in: 32400 });

function fetchSequence(...responses: (Response | Error)[]) {
  const queue = [...responses];
  return vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => {
    const next = queue.shift();
    if (!next) throw new Error('unexpected request');
    if (next instanceof Error) throw next;
    return next;
  });
}

const completed = (value = '69.99', currency = 'USD', status = 'COMPLETED') => ({
  id: '5O190127TN364715T',
  status: 'COMPLETED',
  purchase_units: [{ payments: { captures: [{ id: '3C679366HH908993F', status, amount: { currency_code: currency, value } } ] } }],
});

beforeEach(() => resetPayPalTokenCache());

describe('PayPal configuration', () => {
  it('is disabled without both credentials', () => {
    expect(getPayPalConfig({} as unknown as NodeJS.ProcessEnv)).toBeNull();
    expect(getPayPalConfig({ PAYPAL_CLIENT_ID: 'x' } as unknown as NodeJS.ProcessEnv)).toBeNull();
    expect(getPayPalConfig({ PAYPAL_CLIENT_ID: ' ', PAYPAL_CLIENT_SECRET: 'y' } as unknown as NodeJS.ProcessEnv)).toBeNull();
  });

  it('defaults to the sandbox and only goes live when asked explicitly', () => {
    const env = { PAYPAL_CLIENT_ID: 'x', PAYPAL_CLIENT_SECRET: 'y' } as unknown as NodeJS.ProcessEnv;
    expect(getPayPalConfig(env)?.baseUrl).toBe('https://api-m.sandbox.paypal.com');
    expect(getPayPalConfig({ ...env, PAYPAL_ENVIRONMENT: 'production' })?.environment).toBe('sandbox');
    expect(getPayPalConfig({ ...env, PAYPAL_ENVIRONMENT: 'LIVE' })?.baseUrl).toBe('https://api-m.paypal.com');
  });

  it('builds redirect URLs from configuration only', () => {
    expect(appBaseUrl({ APP_URL: 'https://shop.example.com/some/path' } as unknown as NodeJS.ProcessEnv)).toBe('https://shop.example.com');
    expect(appBaseUrl({} as unknown as NodeJS.ProcessEnv)).toBe('http://127.0.0.1:3100');
  });
});

describe('PayPal helpers', () => {
  it('formats amounts with two decimals and rejects invalid totals', () => {
    expect(toPayPalAmount(69.99)).toBe('69.99');
    expect(toPayPalAmount(10)).toBe('10.00');
    expect(toPayPalAmount(0.1 + 0.2)).toBe('0.30');
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => toPayPalAmount(bad)).toThrow(PayPalError);
    }
  });

  it('accepts only https paypal.com links', () => {
    expect(isPayPalUrl('https://www.sandbox.paypal.com/checkoutnow?token=X')).toBe(true);
    expect(isPayPalUrl('https://paypal.com/x')).toBe(true);
    expect(isPayPalUrl('http://www.paypal.com/x')).toBe(false);
    expect(isPayPalUrl('https://paypal.com.evil.example/x')).toBe(false);
    expect(isPayPalUrl('https://evilpaypal.com/x')).toBe(false);
    expect(isPayPalUrl('javascript:alert(1)')).toBe(false);
    expect(isPayPalUrl('/relative')).toBe(false);
  });

  it('creates a capture order for exactly our total and order id', () => {
    const body = buildCreateOrderBody({ orderId: ORDER_ID, total: 69.99, returnUrl: 'https://a/r', cancelUrl: 'https://a/c' });
    expect(body.intent).toBe('CAPTURE');
    expect(body.purchase_units[0]).toMatchObject({
      reference_id: ORDER_ID,
      custom_id: ORDER_ID,
      amount: { currency_code: 'USD', value: '69.99' },
    });
    expect(body.payment_source.paypal.experience_context).toMatchObject({
      return_url: 'https://a/r',
      cancel_url: 'https://a/c',
      user_action: 'PAY_NOW',
    });
  });

  it('verifies status, capture id, currency and the exact amount', () => {
    expect(verifyCapture(readCapture(completed()), 69.99)).toBe(true);
    expect(verifyCapture(readCapture(completed('69.98')), 69.99)).toBe(false);
    expect(verifyCapture(readCapture(completed('69.99', 'EUR')), 69.99)).toBe(false);
    expect(verifyCapture(readCapture(completed('69.99', 'USD', 'PENDING')), 69.99)).toBe(false);
    expect(verifyCapture(readCapture({}), 69.99)).toBe(false);
    expect(verifyCapture(readCapture(null), 69.99)).toBe(false);
  });
});

describe('PayPal API calls', () => {
  it('caches the access token and sends Basic auth to the token endpoint', async () => {
    const fetchMock = fetchSequence(tokenResponse());
    expect(await getAccessToken(CONFIG, fetchMock as unknown as typeof fetch)).toBe('access-token');
    expect(await getAccessToken(CONFIG, fetchMock as unknown as typeof fetch)).toBe('access-token');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api-m.sandbox.paypal.com/v1/oauth2/token');
    expect((init.headers as Record<string, string>).Authorization).toBe(
      `Basic ${Buffer.from('client-id:client-secret').toString('base64')}`,
    );
  });

  it('fails closed when authentication fails', async () => {
    await expect(getAccessToken(CONFIG, fetchSequence(json({}, 401)) as unknown as typeof fetch)).rejects.toMatchObject({
      code: 'paypal_auth_failed',
    });
  });

  it('creates an order with an idempotent request id and returns the payer-action link', async () => {
    const fetchMock = fetchSequence(
      tokenResponse(),
      json({ id: '5O190127TN364715T', status: 'PAYER_ACTION_REQUIRED', links: [
        { rel: 'self', href: 'https://api-m.sandbox.paypal.com/v2/checkout/orders/5O190127TN364715T' },
        { rel: 'payer-action', href: 'https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T' },
      ] }),
    );
    const result = await createPayPalOrder(
      CONFIG,
      { orderId: ORDER_ID, total: 69.99, returnUrl: 'https://a/r', cancelUrl: 'https://a/c' },
      fetchMock as unknown as typeof fetch,
    );
    expect(result).toEqual({
      paypalOrderId: '5O190127TN364715T',
      approveUrl: 'https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T',
    });
    const [, init] = fetchMock.mock.calls[1];
    expect((init.headers as Record<string, string>)['PayPal-Request-Id']).toBe(`easyshop-create-${ORDER_ID}`);
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer access-token');
  });

  it('refuses an approval link that is not on paypal.com', async () => {
    const fetchMock = fetchSequence(
      tokenResponse(),
      json({ id: '5O190127TN364715T', links: [{ rel: 'payer-action', href: 'https://evil.example/pay' }] }),
    );
    await expect(
      createPayPalOrder(CONFIG, { orderId: ORDER_ID, total: 1, returnUrl: 'https://a/r', cancelUrl: 'https://a/c' }, fetchMock as unknown as typeof fetch),
    ).rejects.toMatchObject({ code: 'paypal_no_approval_link' });
  });

  it('captures with an idempotent request id', async () => {
    const fetchMock = fetchSequence(tokenResponse(), json(completed(), 201));
    const capture = await capturePayPalOrder(CONFIG, '5O190127TN364715T', ORDER_ID, fetchMock as unknown as typeof fetch);
    expect(capture).toMatchObject({ captureId: '3C679366HH908993F', captureStatus: 'COMPLETED', value: '69.99' });
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe('https://api-m.sandbox.paypal.com/v2/checkout/orders/5O190127TN364715T/capture');
    expect((init.headers as Record<string, string>)['PayPal-Request-Id']).toBe(`easyshop-capture-${ORDER_ID}`);
  });

  it('distinguishes a definite refusal from an ambiguous failure', async () => {
    await expect(
      capturePayPalOrder(CONFIG, 'ABC123', ORDER_ID, fetchSequence(tokenResponse(), json({ name: 'UNPROCESSABLE_ENTITY' }, 422)) as unknown as typeof fetch),
    ).rejects.toMatchObject({ code: 'paypal_capture_failed' });
    await expect(
      capturePayPalOrder(CONFIG, 'ABC123', ORDER_ID, fetchSequence(json({}, 503)) as unknown as typeof fetch),
    ).rejects.toMatchObject({ code: 'paypal_request_failed' });
    await expect(
      capturePayPalOrder(CONFIG, 'ABC123', ORDER_ID, fetchSequence(new TypeError('network')) as unknown as typeof fetch),
    ).rejects.toMatchObject({ code: 'paypal_request_failed' });
  });

  it('never sends a malformed PayPal order id into the request path', async () => {
    const fetchMock = fetchSequence();
    await expect(capturePayPalOrder(CONFIG, '../oauth2', ORDER_ID, fetchMock as unknown as typeof fetch)).rejects.toBeInstanceOf(PayPalError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
