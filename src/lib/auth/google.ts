import { createHash, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  EncryptJWT,
  createRemoteJWKSet,
  jwtDecrypt,
  jwtVerify,
  type JWTVerifyGetKey,
} from 'jose';

import { safeRedirect } from './redirect';

/**
 * Google OAuth 2.0 / OpenID Connect (authorization code flow with PKCE).
 *
 * - Scopes: openid email profile only. EasyShop never sees the Google password.
 * - state (CSRF), nonce (ID token replay) and a PKCE S256 verifier are kept in
 *   a short-lived, encrypted, httpOnly cookie scoped to /api/auth/google.
 * - The ID token is verified server-side: RS256 signature against Google's
 *   published keys, issuer, audience, expiry, nonce and email_verified.
 * - The Google account is identified by `sub`, never by email alone.
 */

export const GOOGLE_AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
export const GOOGLE_JWKS_URI = 'https://www.googleapis.com/oauth2/v3/certs';
export const GOOGLE_ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];
export const GOOGLE_SCOPES = 'openid email profile';
export const GOOGLE_CALLBACK_PATH = '/api/auth/google/callback';
export const GOOGLE_FLOW_COOKIE = 'es_google_oauth';
export const GOOGLE_FLOW_MAX_AGE = 10 * 60;

export type GoogleIntent = 'login' | 'register' | 'link';

export type GoogleConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Reads the OAuth client from the environment. Returns null (feature off)
 * unless all values are present and the redirect URI is safe: it must end in
 * the callback path and use https unless it points at this machine.
 */
export function getGoogleConfig(env: NodeJS.ProcessEnv = process.env): GoogleConfig | null {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  const appUrl = env.APP_URL?.trim() || env.NEXTAUTH_URL?.trim();
  let redirectUri = env.GOOGLE_REDIRECT_URI?.trim();

  if (!redirectUri && appUrl) {
    try {
      redirectUri = new URL(GOOGLE_CALLBACK_PATH, appUrl).toString();
    } catch {
      redirectUri = undefined;
    }
  }

  if (!clientId || !clientSecret || !redirectUri) return null;

  try {
    const url = new URL(redirectUri);
    const secure = url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname));
    if (!secure || url.pathname !== GOOGLE_CALLBACK_PATH || url.search || url.hash || url.username || url.password) {
      return null;
    }
  } catch {
    return null;
  }

  return { clientId, clientSecret, redirectUri };
}

export const isGoogleConfigured = () => getGoogleConfig() !== null;

const base64url = (buffer: Buffer) => buffer.toString('base64url');

export const randomToken = (bytes = 32) => base64url(randomBytes(bytes));

/** PKCE S256: BASE64URL(SHA-256(verifier)). */
export const pkceChallenge = (verifier: string) =>
  base64url(createHash('sha256').update(verifier).digest());

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export type FlowState = {
  state: string;
  nonce: string;
  verifier: string;
  intent: GoogleIntent;
  redirect: string;
  /** Set for intent=link: the account the Google identity will be linked to. */
  linkUserId?: string;
};

function flowKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || new TextEncoder().encode(secret).length < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes');
  }
  // Separate key for this purpose, derived from the existing app secret.
  return new Uint8Array(hkdfSync('sha256', secret, 'easyshop', 'google-oauth-flow-v1', 32));
}

export function createFlowState(intent: GoogleIntent, redirect: string | null | undefined, linkUserId?: string): FlowState {
  return {
    state: randomToken(),
    nonce: randomToken(),
    verifier: randomToken(48),
    intent,
    redirect: safeRedirect(redirect),
    ...(linkUserId ? { linkUserId } : {}),
  };
}

export async function sealFlowState(flow: FlowState): Promise<string> {
  return new EncryptJWT({ ...flow })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt()
    .setExpirationTime(`${GOOGLE_FLOW_MAX_AGE}s`)
    .encrypt(flowKey());
}

export async function openFlowState(sealed: string | undefined): Promise<FlowState | null> {
  if (!sealed) return null;
  try {
    const { payload } = await jwtDecrypt(sealed, flowKey(), {
      keyManagementAlgorithms: ['dir'],
      contentEncryptionAlgorithms: ['A256GCM'],
      requiredClaims: ['exp'],
    });
    const { state, nonce, verifier, intent, redirect, linkUserId } = payload as Record<string, unknown>;
    if (
      typeof state !== 'string' || typeof nonce !== 'string' || typeof verifier !== 'string' ||
      (intent !== 'login' && intent !== 'register' && intent !== 'link') ||
      typeof redirect !== 'string' ||
      (linkUserId !== undefined && typeof linkUserId !== 'string')
    ) {
      return null;
    }
    return { state, nonce, verifier, intent, redirect: safeRedirect(redirect), ...(linkUserId ? { linkUserId } : {}) };
  } catch {
    return null;
  }
}

export function flowCookieOptions(maxAge = GOOGLE_FLOW_MAX_AGE) {
  return {
    httpOnly: true,
    // Secure in production and whenever the app is served over HTTPS.
    secure:
      process.env.NODE_ENV === 'production' ||
      (process.env.GOOGLE_REDIRECT_URI ?? '').toLowerCase().startsWith('https://'),
    // Lax: sent on Google's top-level redirect back to the callback.
    sameSite: 'lax' as const,
    path: '/api/auth/google',
    maxAge,
  };
}

export function buildAuthorizationUrl(config: GoogleConfig, flow: FlowState): string {
  const url = new URL(GOOGLE_AUTH_ENDPOINT);
  url.search = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
    scope: GOOGLE_SCOPES,
    state: flow.state,
    nonce: flow.nonce,
    code_challenge: pkceChallenge(flow.verifier),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString();
  return url.toString();
}

export class GoogleAuthError extends Error {
  constructor(public readonly code: string, message?: string) {
    super(message ?? code);
    this.name = 'GoogleAuthError';
  }
}

/** Exchanges the authorization code (server to server, with the PKCE verifier). */
export async function exchangeCode(
  config: GoogleConfig,
  code: string,
  verifier: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  let response: Response;
  try {
    response = await fetchImpl(GOOGLE_TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
        code_verifier: verifier,
      }).toString(),
      signal: AbortSignal.timeout(10_000),
      cache: 'no-store',
    });
  } catch {
    throw new GoogleAuthError('google_unreachable');
  }

  if (!response.ok) throw new GoogleAuthError('google_token_exchange');

  const body = (await response.json().catch(() => null)) as { id_token?: unknown } | null;
  if (!body || typeof body.id_token !== 'string') throw new GoogleAuthError('google_token_exchange');
  return body.id_token;
}

export type GoogleIdentity = {
  sub: string;
  email: string;
  name?: string;
  picture?: string;
};

let jwks: JWTVerifyGetKey | null = null;
const googleKeys = () => (jwks ??= createRemoteJWKSet(new URL(GOOGLE_JWKS_URI)));

/** Only Google-hosted https profile pictures are kept. */
export function safeGooglePicture(picture: unknown): string | undefined {
  if (typeof picture !== 'string' || picture.length > 2048) return undefined;
  try {
    const url = new URL(picture);
    return url.protocol === 'https:' && url.hostname.endsWith('.googleusercontent.com') ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Verifies a Google ID token and returns the identity.
 * `keys` is injectable for tests; production uses Google's JWKS.
 */
export async function verifyGoogleIdToken(
  idToken: string,
  { clientId, nonce }: { clientId: string; nonce: string },
  keys: JWTVerifyGetKey = googleKeys(),
): Promise<GoogleIdentity> {
  let payload: Record<string, unknown>;
  try {
    ({ payload } = await jwtVerify(idToken, keys, {
      algorithms: ['RS256'],
      issuer: GOOGLE_ISSUERS,
      audience: clientId,
      requiredClaims: ['sub', 'exp', 'iat'],
      clockTolerance: 60,
    }));
  } catch {
    throw new GoogleAuthError('google_invalid_token');
  }

  if (payload.azp !== undefined && payload.azp !== clientId) throw new GoogleAuthError('google_invalid_token');
  if (typeof payload.nonce !== 'string' || !safeEqual(payload.nonce, nonce)) throw new GoogleAuthError('google_invalid_token');
  if (typeof payload.sub !== 'string' || !/^[0-9A-Za-z_-]{1,255}$/.test(payload.sub)) throw new GoogleAuthError('google_invalid_token');
  if (typeof payload.email !== 'string' || !payload.email.includes('@') || payload.email.length > 320) {
    throw new GoogleAuthError('google_email_missing');
  }
  if (payload.email_verified !== true) throw new GoogleAuthError('google_email_unverified');

  const name = typeof payload.name === 'string' ? payload.name.trim().slice(0, 100) : undefined;
  return {
    sub: payload.sub,
    email: payload.email.toLowerCase(),
    ...(name ? { name } : {}),
    ...(safeGooglePicture(payload.picture) ? { picture: safeGooglePicture(payload.picture) } : {}),
  };
}

export { GOOGLE_ERROR_MESSAGES, googleErrorMessage } from './google-errors';
