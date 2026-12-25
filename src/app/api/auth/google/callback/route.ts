import type { NextRequest } from 'next/server';

import dbConnect from '@/lib/db';
import {
  GOOGLE_FLOW_COOKIE,
  GoogleAuthError,
  exchangeCode,
  getGoogleConfig,
  openFlowState,
  safeEqual,
  verifyGoogleIdToken,
} from '@/lib/auth/google';
import { resolveGoogleUser } from '@/lib/auth/google-account';
import { SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth/session';
import { generateToken, verifyToken } from '@/lib/auth/utils';

import { clearFlowCookie, errorDestination, hardened, redirectTo } from '../shared';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/google/callback?code&state
 * Google redirects here after the user chooses an account.
 */
export async function GET(request: NextRequest) {
  const config = getGoogleConfig();
  const params = request.nextUrl.searchParams;
  const flow = await openFlowState(request.cookies.get(GOOGLE_FLOW_COOKIE)?.value);

  const fail = (code: string) =>
    hardened(clearFlowCookie(redirectTo(errorDestination(flow?.intent, code, flow?.redirect), config)));

  if (!config) return fail('google_not_configured');

  // The state must match the one bound to this browser (CSRF / login CSRF).
  const state = params.get('state');
  if (!flow || !state || !safeEqual(state, flow.state)) return fail('google_state');

  const providerError = params.get('error');
  if (providerError) return fail(providerError === 'access_denied' ? 'google_cancelled' : 'google_failed');

  const code = params.get('code');
  if (!code || code.length > 2048) return fail('google_failed');

  try {
    const idToken = await exchangeCode(config, code, flow.verifier);
    const identity = await verifyGoogleIdToken(idToken, { clientId: config.clientId, nonce: flow.nonce });

    // Linking requires the same signed-in user that started the flow.
    let linkUserId: string | undefined;
    if (flow.intent === 'link') {
      const session = await verifyToken(request.cookies.get(SESSION_COOKIE)?.value ?? '');
      if (!session || session.userId !== flow.linkUserId) return fail('google_link_session');
      linkUserId = session.userId;
    }

    await dbConnect();
    const user = await resolveGoogleUser(identity, flow.intent, linkUserId);

    // A fresh session token is always issued (no session fixation).
    const token = await generateToken({ userId: user.id, role: user.role });
    const destination = flow.intent === 'link' ? '/profile?google=linked' : flow.redirect;
    const response = redirectTo(destination, config);
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return hardened(clearFlowCookie(response));
  } catch (error) {
    if (error instanceof GoogleAuthError) return fail(error.code);
    console.error('Google sign-in failed:', error instanceof Error ? error.name : 'unknown error');
    return fail('google_failed');
  }
}
