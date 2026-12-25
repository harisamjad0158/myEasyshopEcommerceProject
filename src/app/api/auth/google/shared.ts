import { NextResponse } from 'next/server';

import {
  GOOGLE_FLOW_COOKIE,
  flowCookieOptions,
  type GoogleConfig,
  type GoogleIntent,
} from '@/lib/auth/google';
import { safeRedirect } from '@/lib/auth/redirect';

/**
 * 303 redirect to a path on this app. With Google configured the origin comes
 * from the registered redirect URI; otherwise the Location is relative. The
 * request's Host header or bind address (e.g. 0.0.0.0 behind the standalone
 * server) is never used.
 */
export function redirectTo(path: string, config: GoogleConfig | null): NextResponse {
  const safe = safeRedirect(path);
  if (config) return NextResponse.redirect(new URL(safe, new URL(config.redirectUri).origin), 303);
  return new NextResponse(null, { status: 303, headers: { Location: safe } });
}

/** Where to send the user when the flow fails, with a short error code. */
export function errorDestination(intent: GoogleIntent | undefined, code: string, redirect?: string): string {
  const params = new URLSearchParams({ error: code });
  if (intent === 'link') {
    return `/profile?${new URLSearchParams({ google: code }).toString()}`;
  }
  const safe = safeRedirect(redirect);
  if (safe !== '/') params.set('redirect', safe);
  return `${intent === 'register' ? '/register' : '/login'}?${params.toString()}`;
}

/** Security headers for every OAuth response. */
export function hardened(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}

export function clearFlowCookie(response: NextResponse): NextResponse {
  response.cookies.set(GOOGLE_FLOW_COOKIE, '', { ...flowCookieOptions(0), expires: new Date(0) });
  return response;
}
