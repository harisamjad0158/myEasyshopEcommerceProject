import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { randomBytes } from 'node:crypto';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair, type JWK } from 'jose';

import {
  GOOGLE_CALLBACK_PATH,
  GoogleAuthError,
  buildAuthorizationUrl,
  createFlowState,
  exchangeCode,
  flowCookieOptions,
  getGoogleConfig,
  googleErrorMessage,
  openFlowState,
  pkceChallenge,
  safeEqual,
  safeGooglePicture,
  sealFlowState,
  verifyGoogleIdToken,
} from '@/lib/auth/google';

const CLIENT_ID = 'test-client.apps.googleusercontent.com';
const NONCE = 'nonce-123';
const config = {
  clientId: CLIENT_ID,
  clientSecret: 'test-secret',
  redirectUri: 'http://127.0.0.1:3100/api/auth/google/callback',
};

let privateKey: CryptoKey;
let keys: ReturnType<typeof createLocalJWKSet>;
let otherPrivateKey: CryptoKey;

beforeAll(async () => {
  const pair = await generateKeyPair('RS256');
  privateKey = pair.privateKey as CryptoKey;
  const jwk: JWK = { ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };
  keys = createLocalJWKSet({ keys: [jwk] });
  otherPrivateKey = (await generateKeyPair('RS256')).privateKey as CryptoKey;
});

beforeEach(() => {
  vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
});

type Claims = Record<string, unknown>;
const baseClaims = (): Claims => ({
  iss: 'https://accounts.google.com',
  aud: CLIENT_ID,
  azp: CLIENT_ID,
  sub: '1234567890',
  email: 'Shopper@Example.com',
  email_verified: true,
  name: 'Test Shopper',
  picture: 'https://lh3.googleusercontent.com/a/photo',
  nonce: NONCE,
});

async function idToken(claims: Claims = baseClaims(), opts: { key?: CryptoKey; exp?: string | number; alg?: string } = {}) {
  return new SignJWT(claims)
    .setProtectedHeader({ alg: opts.alg ?? 'RS256', kid: 'k1' })
    .setIssuedAt()
    .setExpirationTime(opts.exp ?? '5m')
    .sign(opts.key ?? privateKey);
}

describe('Google configuration', () => {
  const env = (vars: Record<string, string>) => vars as unknown as NodeJS.ProcessEnv;

  it('is disabled without client id or secret', () => {
    expect(getGoogleConfig(env({}))).toBeNull();
    expect(getGoogleConfig(env({ GOOGLE_CLIENT_ID: 'a', GOOGLE_REDIRECT_URI: config.redirectUri }))).toBeNull();
  });

  it('accepts a localhost http redirect URI with the exact callback path', () => {
    expect(
      getGoogleConfig(env({ GOOGLE_CLIENT_ID: 'a', GOOGLE_CLIENT_SECRET: 'b', GOOGLE_REDIRECT_URI: config.redirectUri })),
    ).toEqual({ clientId: 'a', clientSecret: 'b', redirectUri: config.redirectUri });
  });

  it('derives the redirect URI from APP_URL', () => {
    expect(
      getGoogleConfig(env({ GOOGLE_CLIENT_ID: 'a', GOOGLE_CLIENT_SECRET: 'b', APP_URL: 'https://shop.example.com' }))?.redirectUri,
    ).toBe(`https://shop.example.com${GOOGLE_CALLBACK_PATH}`);
  });

  it.each([
    'http://shop.example.com/api/auth/google/callback',
    'https://shop.example.com/other',
    'https://shop.example.com/api/auth/google/callback?x=1',
    'https://user:pw@shop.example.com/api/auth/google/callback',
    'javascript:alert(1)',
  ])('rejects unsafe redirect URI %s', (uri) => {
    expect(getGoogleConfig(env({ GOOGLE_CLIENT_ID: 'a', GOOGLE_CLIENT_SECRET: 'b', GOOGLE_REDIRECT_URI: uri }))).toBeNull();
  });
});

describe('Authorization request', () => {
  it('uses PKCE S256 (RFC 7636 test vector)', () => {
    expect(pkceChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe(
      'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
    );
  });

  it('requests only openid email profile with state, nonce and challenge', () => {
    const flow = createFlowState('login', '/checkout');
    const url = new URL(buildAuthorizationUrl(config, flow));
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url.searchParams.get('scope')).toBe('openid email profile');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('redirect_uri')).toBe(config.redirectUri);
    expect(url.searchParams.get('state')).toBe(flow.state);
    expect(url.searchParams.get('nonce')).toBe(flow.nonce);
    expect(url.searchParams.get('code_challenge')).toBe(pkceChallenge(flow.verifier));
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.toString()).not.toContain(flow.verifier);
    expect(url.toString()).not.toContain(config.clientSecret);
  });

  it('generates unique, high-entropy state values', () => {
    const a = createFlowState('login', '/');
    const b = createFlowState('login', '/');
    expect(a.state).not.toBe(b.state);
    expect(a.state.length).toBeGreaterThanOrEqual(43);
    expect(a.verifier.length).toBeGreaterThanOrEqual(43);
  });

  it('sanitizes the post-login redirect (no open redirect)', () => {
    expect(createFlowState('login', 'https://evil.example').redirect).toBe('/');
    expect(createFlowState('login', '//evil.example').redirect).toBe('/');
    expect(createFlowState('login', '/checkout?step=1').redirect).toBe('/checkout?step=1');
  });
});

describe('Encrypted flow cookie', () => {
  it('round-trips and is not readable as plain text', async () => {
    const flow = createFlowState('link', '/profile', 'user-1');
    const sealed = await sealFlowState(flow);
    expect(sealed).not.toContain(flow.state);
    expect(sealed).not.toContain(flow.verifier);
    expect(await openFlowState(sealed)).toEqual(flow);
  });

  it('rejects tampered, foreign-key and missing cookies', async () => {
    const sealed = await sealFlowState(createFlowState('login', '/'));
    const tampered = sealed.slice(0, -4) + (sealed.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    expect(await openFlowState(tampered)).toBeNull();
    expect(await openFlowState(undefined)).toBeNull();
    expect(await openFlowState('not-a-jwe')).toBeNull();
    vi.stubEnv('JWT_SECRET', randomBytes(32).toString('hex'));
    expect(await openFlowState(sealed)).toBeNull();
  });

  it('expires after ten minutes', async () => {
    vi.useFakeTimers();
    try {
      const sealed = await sealFlowState(createFlowState('login', '/'));
      vi.advanceTimersByTime(11 * 60 * 1000);
      expect(await openFlowState(sealed)).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('marks the flow cookie Secure in production and whenever the redirect URI is HTTPS', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('GOOGLE_REDIRECT_URI', 'http://127.0.0.1:3100/api/auth/google/callback');
    expect(flowCookieOptions()).toMatchObject({ httpOnly: true, secure: false, sameSite: 'lax', path: '/api/auth/google', maxAge: 600 });
    vi.stubEnv('GOOGLE_REDIRECT_URI', 'https://shop.example.com/api/auth/google/callback');
    expect(flowCookieOptions().secure).toBe(true);
    vi.stubEnv('GOOGLE_REDIRECT_URI', 'http://127.0.0.1:3100/api/auth/google/callback');
    vi.stubEnv('NODE_ENV', 'production');
    expect(flowCookieOptions().secure).toBe(true);
    vi.unstubAllEnvs();
  });

  it('compares secrets in constant time and handles length mismatch', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('ID token verification', () => {
  const verify = (token: string, nonce = NONCE) => verifyGoogleIdToken(token, { clientId: CLIENT_ID, nonce }, keys);

  it('accepts a valid token and returns the identity keyed by sub', async () => {
    expect(await verify(await idToken())).toEqual({
      sub: '1234567890',
      email: 'shopper@example.com',
      name: 'Test Shopper',
      picture: 'https://lh3.googleusercontent.com/a/photo',
    });
  });

  it('accepts the legacy issuer form', async () => {
    await expect(verify(await idToken({ ...baseClaims(), iss: 'accounts.google.com' }))).resolves.toBeTruthy();
  });

  const reject = async (token: string, code: string, nonce?: string) => {
    await expect(verify(token, nonce)).rejects.toMatchObject({ code });
  };

  it('rejects an expired token', async () => {
    await reject(await idToken(baseClaims(), { exp: Math.floor(Date.now() / 1000) - 3600 }), 'google_invalid_token');
  });

  it('rejects the wrong audience', async () => {
    await reject(await idToken({ ...baseClaims(), aud: 'someone-else' }), 'google_invalid_token');
  });

  it('rejects the wrong issuer', async () => {
    await reject(await idToken({ ...baseClaims(), iss: 'https://evil.example' }), 'google_invalid_token');
  });

  it('rejects a token signed by another key', async () => {
    await reject(await idToken(baseClaims(), { key: otherPrivateKey }), 'google_invalid_token');
  });

  it('rejects an HS256 token (algorithm confusion)', async () => {
    const forged = await new SignJWT(baseClaims())
      .setProtectedHeader({ alg: 'HS256', kid: 'k1' })
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(new TextEncoder().encode('x'.repeat(32)));
    await reject(forged, 'google_invalid_token');
  });

  it('rejects a nonce mismatch (replay)', async () => {
    await reject(await idToken(), 'google_invalid_token', 'other-nonce');
  });

  it('rejects a different authorized party', async () => {
    await reject(await idToken({ ...baseClaims(), azp: 'other-client' }), 'google_invalid_token');
  });

  it('rejects an unverified email', async () => {
    await reject(await idToken({ ...baseClaims(), email_verified: false }), 'google_email_unverified');
    await reject(await idToken({ ...baseClaims(), email_verified: 'true' }), 'google_email_unverified');
  });

  it('rejects a missing email or malformed subject', async () => {
    const noEmail = baseClaims();
    delete noEmail.email;
    await reject(await idToken(noEmail), 'google_email_missing');
    await reject(await idToken({ ...baseClaims(), sub: 'bad sub!' }), 'google_invalid_token');
  });

  it('drops profile pictures that are not Google-hosted https URLs', async () => {
    const identity = await verify(await idToken({ ...baseClaims(), picture: 'http://evil.example/x.png' }));
    expect(identity.picture).toBeUndefined();
    expect(safeGooglePicture('https://lh3.googleusercontent.com/a/b')).toBe('https://lh3.googleusercontent.com/a/b');
    expect(safeGooglePicture('https://googleusercontent.com.evil.example/a')).toBeUndefined();
    expect(safeGooglePicture(42)).toBeUndefined();
  });
});

describe('Code exchange', () => {
  it('posts the code, verifier and secret server-to-server and returns the id_token', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ id_token: 'abc', access_token: 'x' }), { status: 200 }));
    await expect(exchangeCode(config, 'the-code', 'the-verifier', fetchImpl as unknown as typeof fetch)).resolves.toBe('abc');
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://oauth2.googleapis.com/token');
    const body = new URLSearchParams(init.body as string);
    expect(body.get('code')).toBe('the-code');
    expect(body.get('code_verifier')).toBe('the-verifier');
    expect(body.get('grant_type')).toBe('authorization_code');
    expect(body.get('redirect_uri')).toBe(config.redirectUri);
  });

  it.each([
    ['an error status', async () => new Response('{"error":"invalid_grant"}', { status: 400 }), 'google_token_exchange'],
    ['a response without id_token', async () => new Response('{}', { status: 200 }), 'google_token_exchange'],
    ['a network failure', async () => { throw new Error('ECONNRESET'); }, 'google_unreachable'],
  ])('fails safely on %s', async (_label, impl, code) => {
    await expect(exchangeCode(config, 'c', 'v', vi.fn(impl) as unknown as typeof fetch)).rejects.toMatchObject({ code });
  });
});

describe('Error messages', () => {
  it('maps known codes and ignores unknown input', () => {
    expect(googleErrorMessage('google_link_required')).toMatch(/link Google from your profile/);
    expect(googleErrorMessage('<script>')).toBeUndefined();
    expect(googleErrorMessage(null)).toBeUndefined();
    expect(new GoogleAuthError('x').code).toBe('x');
  });
});
