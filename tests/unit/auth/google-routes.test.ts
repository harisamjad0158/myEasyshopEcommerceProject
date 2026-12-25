import { beforeEach, describe, expect, it, vi } from 'vitest';
import { randomBytes } from 'node:crypto';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  connect: vi.fn(),
  findOne: vi.fn(),
  findById: vi.fn(),
  findOneAndUpdate: vi.fn(),
  updateOne: vi.fn(),
  create: vi.fn(),
  exchangeCode: vi.fn(),
  verifyGoogleIdToken: vi.fn(),
}));

vi.mock('@/lib/db', () => ({ default: mocks.connect }));
vi.mock('@/lib/models/user', () => ({
  default: {
    findOne: mocks.findOne,
    findById: mocks.findById,
    findOneAndUpdate: mocks.findOneAndUpdate,
    updateOne: mocks.updateOne,
    create: mocks.create,
  },
}));
vi.mock('@/lib/auth/google', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth/google')>();
  return { ...actual, exchangeCode: mocks.exchangeCode, verifyGoogleIdToken: mocks.verifyGoogleIdToken };
});

import { GET as start, POST as startPost } from '@/app/api/auth/google/start/route';
import { GET as callback } from '@/app/api/auth/google/callback/route';
import { GET as status } from '@/app/api/auth/google/status/route';
import { resolveGoogleUser } from '@/lib/auth/google-account';
import {
  GOOGLE_FLOW_COOKIE,
  GoogleAuthError,
  createFlowState,
  sealFlowState,
  type FlowState,
} from '@/lib/auth/google';
import { generateToken, verifyToken } from '@/lib/auth/utils';

const ORIGIN = 'http://127.0.0.1:3100';
const identity = { sub: 'g-123', email: 'shopper@example.com', name: 'Shopper', picture: 'https://lh3.googleusercontent.com/a/p' };

/** Mongoose-like query: awaitable, with .select(). */
const query = <T>(value: T) => {
  const promise = Promise.resolve(value) as Promise<T> & { select: () => Promise<T> };
  promise.select = () => Promise.resolve(value);
  return promise;
};

const userDoc = (fields: Record<string, unknown>): Record<string, unknown> & { save: ReturnType<typeof vi.fn> } => ({
  _id: { toString: () => String(fields.id) },
  role: 'user',
  save: vi.fn(async () => undefined),
  ...fields,
});

function configure() {
  vi.stubEnv('GOOGLE_CLIENT_ID', 'client-id');
  vi.stubEnv('GOOGLE_CLIENT_SECRET', 'client-secret');
  vi.stubEnv('GOOGLE_REDIRECT_URI', `${ORIGIN}/api/auth/google/callback`);
}

async function callbackRequest(flow: FlowState | null, params: Record<string, string>, sessionToken?: string) {
  const url = new URL(`${ORIGIN}/api/auth/google/callback`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const cookies = [];
  if (flow) cookies.push(`${GOOGLE_FLOW_COOKIE}=${await sealFlowState(flow)}`);
  if (sessionToken) cookies.push(`token=${sessionToken}`);
  return new NextRequest(url, { headers: cookies.length ? { cookie: cookies.join('; ') } : {} });
}

const location = (res: Response) => new URL(res.headers.get('location') as string, 'http://relative.invalid');
const setCookies = (res: Response) => res.headers.getSetCookie();

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
  vi.spyOn(console, 'error').mockImplementation(() => {});
  mocks.connect.mockResolvedValue(undefined);
});

describe('Account resolution', () => {
  it('signs in an existing Google user by sub', async () => {
    mocks.findOne.mockReturnValueOnce(query(userDoc({ id: 'u1', googleSub: 'g-123', avatar: identity.picture })));
    await expect(resolveGoogleUser(identity, 'login')).resolves.toEqual({ id: 'u1', role: 'user', created: false, linked: false });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('creates a new account with the user role and no password', async () => {
    mocks.findOne.mockReturnValueOnce(query(null)).mockReturnValueOnce(query(null));
    mocks.create.mockResolvedValue(userDoc({ id: 'new' }));
    await expect(resolveGoogleUser(identity, 'register')).resolves.toMatchObject({ id: 'new', role: 'user', created: true });
    const created = mocks.create.mock.calls[0][0];
    expect(created).toMatchObject({ email: identity.email, googleSub: 'g-123', role: 'user' });
    expect(created).not.toHaveProperty('password');
  });

  it('refuses to take over an existing email account (no automatic linking)', async () => {
    mocks.findOne.mockReturnValueOnce(query(null)).mockReturnValueOnce(query(userDoc({ id: 'local' })));
    await expect(resolveGoogleUser(identity, 'login')).rejects.toMatchObject({ code: 'google_link_required' });
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('treats a duplicate-key race as an existing account', async () => {
    mocks.findOne.mockReturnValue(query(null));
    mocks.create.mockRejectedValue(Object.assign(new Error('E11000'), { code: 11000 }));
    await expect(resolveGoogleUser(identity, 'login')).rejects.toMatchObject({ code: 'google_link_required' });
  });

  it('never signs in an administrator through Google', async () => {
    mocks.findOne.mockReturnValueOnce(query(userDoc({ id: 'admin', role: 'admin', googleSub: 'g-123' })));
    await expect(resolveGoogleUser(identity, 'login')).rejects.toMatchObject({ code: 'google_admin_not_allowed' });
  });

  it('links Google to the signed-in account with one atomic conditional update', async () => {
    const current = userDoc({ id: 'u1' });
    mocks.findOne.mockReturnValueOnce(query(null));
    mocks.findById.mockReturnValueOnce(query(current));
    mocks.findOneAndUpdate.mockResolvedValueOnce(userDoc({ id: 'u1', googleSub: 'g-123' }));
    await expect(resolveGoogleUser(identity, 'link', 'u1')).resolves.toMatchObject({ id: 'u1', linked: true });
    expect(mocks.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: 'u1', role: 'user', $or: [{ googleSub: { $exists: false } }, { googleSub: null }] },
      { $set: { googleSub: 'g-123' } },
      { returnDocument: 'after' },
    );
    // No read-modify-write of the whole document.
    expect(current.save).not.toHaveBeenCalled();
    expect(mocks.updateOne).toHaveBeenCalledWith(
      { _id: 'u1', $or: [{ avatar: { $exists: false } }, { avatar: null }, { avatar: '' }] },
      { $set: { avatar: identity.picture } },
    );
  });

  it('refuses the link when the account changed concurrently (linked elsewhere or promoted)', async () => {
    mocks.findOne.mockReturnValueOnce(query(null));
    mocks.findById.mockReturnValueOnce(query(userDoc({ id: 'u1' })));
    mocks.findOneAndUpdate.mockResolvedValueOnce(null);
    await expect(resolveGoogleUser(identity, 'link', 'u1')).rejects.toMatchObject({ code: 'google_link_conflict' });
    expect(mocks.updateOne).not.toHaveBeenCalled();
  });

  it('maps a duplicate googleSub during linking to already-linked', async () => {
    mocks.findOne.mockReturnValueOnce(query(null));
    mocks.findById.mockReturnValueOnce(query(userDoc({ id: 'u1' })));
    mocks.findOneAndUpdate.mockRejectedValueOnce(Object.assign(new Error('E11000'), { code: 11000 }));
    await expect(resolveGoogleUser(identity, 'link', 'u1')).rejects.toMatchObject({ code: 'google_already_linked' });
  });

  it('refuses to link a Google account that belongs to someone else', async () => {
    mocks.findOne.mockReturnValueOnce(query(userDoc({ id: 'other', googleSub: 'g-123' })));
    await expect(resolveGoogleUser(identity, 'link', 'u1')).rejects.toMatchObject({ code: 'google_already_linked' });
  });

  it('refuses to replace an existing different Google link', async () => {
    mocks.findOne.mockReturnValueOnce(query(null));
    mocks.findById.mockReturnValueOnce(query(userDoc({ id: 'u1', googleSub: 'g-999' })));
    await expect(resolveGoogleUser(identity, 'link', 'u1')).rejects.toMatchObject({ code: 'google_link_conflict' });
  });

  it('requires a session to link', async () => {
    mocks.findOne.mockReturnValueOnce(query(null));
    await expect(resolveGoogleUser(identity, 'link')).rejects.toMatchObject({ code: 'google_link_session' });
  });
});

describe('GET /api/auth/google/status', () => {
  it('reports disabled without exposing configuration', async () => {
    const res = status();
    expect(await res.json()).toEqual({ enabled: false });
  });

  it('reports enabled when configured', async () => {
    configure();
    expect(await status().json()).toEqual({ enabled: true });
  });
});

describe('GET /api/auth/google/start', () => {
  it('redirects back with an error when Google is not configured', async () => {
    const res = await start(new NextRequest(`${ORIGIN}/api/auth/google/start?intent=login`));
    expect(res.status).toBe(303);
    expect(location(res).pathname).toBe('/login');
    expect(location(res).searchParams.get('error')).toBe('google_not_configured');
    // Never derived from the request Host / bind address.
    expect(res.headers.get('location')).toBe('/login?error=google_not_configured');
  });

  it('never redirects to the request host, even a 0.0.0.0 bind address', async () => {
    const res = await start(new NextRequest('http://0.0.0.0:3000/api/auth/google/start?intent=register&redirect=/checkout'));
    expect(res.headers.get('location')).toBe('/register?error=google_not_configured&redirect=%2Fcheckout');
  });

  it('redirects to Google and sets a short-lived httpOnly flow cookie', async () => {
    configure();
    const res = await start(new NextRequest(`${ORIGIN}/api/auth/google/start?intent=register&redirect=/checkout`));
    expect(res.status).toBe(303);
    expect(location(res).hostname).toBe('accounts.google.com');
    const cookie = setCookies(res).find((c) => c.startsWith(`${GOOGLE_FLOW_COOKIE}=`)) as string;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=lax/i);
    expect(cookie).toMatch(/Path=\/api\/auth\/google/);
    expect(cookie).toMatch(/Max-Age=600/);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
  });

  it('POST link: without configuration redirects to the profile with a notice and touches nothing', async () => {
    const res = await startPost(
      new NextRequest('http://0.0.0.0:3000/api/auth/google/start', {
        method: 'POST',
        headers: { origin: 'https://evil.example', 'content-type': 'application/x-www-form-urlencoded' },
        body: 'intent=link',
      }),
    );
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/profile?google=google_not_configured');
    expect(setCookies(res)).toEqual([]);
  });

  it('POST link: rejects cross-site requests', async () => {
    configure();
    const res = await startPost(
      new NextRequest(`${ORIGIN}/api/auth/google/start`, {
        method: 'POST',
        headers: { origin: 'https://evil.example', 'content-type': 'application/x-www-form-urlencoded' },
        body: 'intent=link',
      }),
    );
    expect(res.status).toBe(403);
  });

  it('POST link: sends anonymous users to sign in', async () => {
    configure();
    const res = await startPost(
      new NextRequest(`${ORIGIN}/api/auth/google/start`, {
        method: 'POST',
        headers: { origin: ORIGIN, 'content-type': 'application/x-www-form-urlencoded' },
        body: 'intent=link',
      }),
    );
    expect(res.status).toBe(303);
    expect(location(res).pathname).toBe('/login');
  });

  it('POST link: starts the flow for a signed-in user', async () => {
    configure();
    const token = await generateToken({ userId: 'u1', role: 'user' });
    const res = await startPost(
      new NextRequest(`${ORIGIN}/api/auth/google/start`, {
        method: 'POST',
        headers: { origin: ORIGIN, cookie: `token=${token}`, 'content-type': 'application/x-www-form-urlencoded' },
        body: 'intent=link',
      }),
    );
    expect(location(res).hostname).toBe('accounts.google.com');
  });
});

describe('GET /api/auth/google/callback', () => {
  beforeEach(configure);

  it('rejects a missing flow cookie (CSRF)', async () => {
    const res = await callback(await callbackRequest(null, { code: 'c', state: 's' }));
    expect(location(res).searchParams.get('error')).toBe('google_state');
    expect(mocks.exchangeCode).not.toHaveBeenCalled();
  });

  it('rejects a state mismatch', async () => {
    const flow = createFlowState('login', '/');
    const res = await callback(await callbackRequest(flow, { code: 'c', state: 'forged' }));
    expect(location(res).searchParams.get('error')).toBe('google_state');
    expect(mocks.exchangeCode).not.toHaveBeenCalled();
  });

  it('reports a cancelled consent', async () => {
    const flow = createFlowState('register', '/');
    const res = await callback(await callbackRequest(flow, { error: 'access_denied', state: flow.state }));
    expect(location(res).pathname).toBe('/register');
    expect(location(res).searchParams.get('error')).toBe('google_cancelled');
  });

  it('reports a failed token exchange without creating a session', async () => {
    const flow = createFlowState('login', '/');
    mocks.exchangeCode.mockRejectedValue(new GoogleAuthError('google_token_exchange'));
    const res = await callback(await callbackRequest(flow, { code: 'c', state: flow.state }));
    expect(location(res).searchParams.get('error')).toBe('google_token_exchange');
    expect(setCookies(res).some((c) => c.startsWith('token=') && !c.startsWith('token=;'))).toBe(false);
  });

  it.each(['google_invalid_token', 'google_email_unverified'])('reports %s from token verification', async (code) => {
    const flow = createFlowState('login', '/');
    mocks.exchangeCode.mockResolvedValue('id-token');
    mocks.verifyGoogleIdToken.mockRejectedValue(new GoogleAuthError(code));
    const res = await callback(await callbackRequest(flow, { code: 'c', state: flow.state }));
    expect(location(res).searchParams.get('error')).toBe(code);
  });

  it('signs in: fresh session cookie, flow cookie cleared, safe redirect', async () => {
    const flow = createFlowState('login', '/checkout');
    mocks.exchangeCode.mockResolvedValue('id-token');
    mocks.verifyGoogleIdToken.mockResolvedValue(identity);
    mocks.findOne.mockReturnValueOnce(query(userDoc({ id: 'u1', googleSub: 'g-123', avatar: identity.picture })));

    const res = await callback(await callbackRequest(flow, { code: 'auth-code', state: flow.state }));

    expect(res.status).toBe(303);
    expect(location(res).toString()).toBe(`${ORIGIN}/checkout`);
    expect(mocks.exchangeCode).toHaveBeenCalledWith(expect.anything(), 'auth-code', flow.verifier);
    expect(mocks.verifyGoogleIdToken).toHaveBeenCalledWith('id-token', { clientId: 'client-id', nonce: flow.nonce });

    const cookies = setCookies(res);
    const session = cookies.find((c) => c.startsWith('token=')) as string;
    expect(session).toMatch(/HttpOnly/i);
    expect(session).toMatch(/SameSite=lax/i);
    const payload = await verifyToken(session.split(';')[0].slice('token='.length));
    expect(payload).toEqual({ userId: 'u1', role: 'user' });
    expect(cookies.find((c) => c.startsWith(`${GOOGLE_FLOW_COOKIE}=`))).toMatch(/Max-Age=0/);
    expect(res.headers.get('location')).not.toContain('auth-code');
  });

  it('replaces any pre-existing session token (no session fixation)', async () => {
    const flow = createFlowState('login', '/');
    const planted = await generateToken({ userId: 'attacker', role: 'user' });
    mocks.exchangeCode.mockResolvedValue('id-token');
    mocks.verifyGoogleIdToken.mockResolvedValue(identity);
    mocks.findOne.mockReturnValueOnce(query(userDoc({ id: 'victim', googleSub: 'g-123', avatar: identity.picture })));
    const res = await callback(await callbackRequest(flow, { code: 'c', state: flow.state }, planted));
    const session = setCookies(res).find((c) => c.startsWith('token=')) as string;
    expect((await verifyToken(session.split(';')[0].slice(6)))?.userId).toBe('victim');
  });

  it('link: requires the same signed-in user that started the flow', async () => {
    const flow = createFlowState('link', '/profile', 'u1');
    mocks.exchangeCode.mockResolvedValue('id-token');
    mocks.verifyGoogleIdToken.mockResolvedValue(identity);
    const other = await generateToken({ userId: 'u2', role: 'user' });
    const res = await callback(await callbackRequest(flow, { code: 'c', state: flow.state }, other));
    expect(location(res).pathname).toBe('/profile');
    expect(location(res).searchParams.get('google')).toBe('google_link_session');
    expect(mocks.findById).not.toHaveBeenCalled();
  });

  it('link: links and returns to the profile', async () => {
    const flow = createFlowState('link', '/profile', 'u1');
    const token = await generateToken({ userId: 'u1', role: 'user' });
    mocks.exchangeCode.mockResolvedValue('id-token');
    mocks.verifyGoogleIdToken.mockResolvedValue(identity);
    mocks.findOne.mockReturnValueOnce(query(null));
    mocks.findById.mockReturnValueOnce(query(userDoc({ id: 'u1' })));
    mocks.findOneAndUpdate.mockResolvedValueOnce(userDoc({ id: 'u1', googleSub: 'g-123' }));
    const res = await callback(await callbackRequest(flow, { code: 'c', state: flow.state }, token));
    expect(location(res).toString()).toBe(`${ORIGIN}/profile?google=linked`);
  });

  it('redirects with a generic error when the database fails', async () => {
    const flow = createFlowState('login', '/');
    mocks.exchangeCode.mockResolvedValue('id-token');
    mocks.verifyGoogleIdToken.mockResolvedValue(identity);
    mocks.connect.mockRejectedValue(new Error('mongodb://user:secret@db down'));
    const res = await callback(await callbackRequest(flow, { code: 'c', state: flow.state }));
    expect(location(res).searchParams.get('error')).toBe('google_failed');
    expect(res.headers.get('location')).not.toContain('secret');
  });

  it('refuses when Google is not configured', async () => {
    vi.stubEnv('GOOGLE_CLIENT_ID', '');
    const flow = createFlowState('login', '/');
    const res = await callback(await callbackRequest(flow, { code: 'c', state: flow.state }));
    expect(location(res).searchParams.get('error')).toBe('google_not_configured');
    expect(res.headers.get('location')?.startsWith('/login?')).toBe(true);
  });
});
