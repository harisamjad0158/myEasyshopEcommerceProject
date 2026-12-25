import { NextRequest, NextResponse } from 'next/server';

import {
  GOOGLE_FLOW_COOKIE,
  buildAuthorizationUrl,
  createFlowState,
  flowCookieOptions,
  getGoogleConfig,
  sealFlowState,
  type GoogleIntent,
} from '@/lib/auth/google';
import { SESSION_COOKIE } from '@/lib/auth/session';
import { verifyToken } from '@/lib/auth/utils';

import { errorDestination, hardened, redirectTo } from '../shared';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function begin(
  request: NextRequest,
  intent: GoogleIntent,
  redirect: string | null,
  linkUserId?: string,
) {
  const config = getGoogleConfig();
  if (!config) {
    return hardened(redirectTo(errorDestination(intent, 'google_not_configured', redirect ?? undefined), null));
  }

  const flow = createFlowState(intent, redirect, linkUserId);
  const response = NextResponse.redirect(buildAuthorizationUrl(config, flow), 303);
  response.cookies.set(GOOGLE_FLOW_COOKIE, await sealFlowState(flow), flowCookieOptions());
  return hardened(response);
}

/** GET /api/auth/google/start?intent=login|register&redirect=/path */
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const intent: GoogleIntent = params.get('intent') === 'register' ? 'register' : 'login';
    return await begin(request, intent, params.get('redirect'));
  } catch {
    return hardened(NextResponse.json({ error: 'Google sign-in is unavailable' }, { status: 500 }));
  }
}

/**
 * POST /api/auth/google/start (form field intent=link): links Google to the
 * signed-in account. POST + same-origin check, so another site cannot start
 * a link flow for the user.
 */
export async function POST(request: NextRequest) {
  try {
    const config = getGoogleConfig();
    // Nothing can be linked without a configuration; no state is touched.
    if (!config) return hardened(redirectTo(errorDestination('link', 'google_not_configured'), null));
    if (request.headers.get('origin') !== new URL(config.redirectUri).origin) {
      return hardened(NextResponse.json({ error: 'Invalid request origin' }, { status: 403 }));
    }

    const form = await request.formData().catch(() => null);
    if (form?.get('intent') !== 'link') {
      return hardened(NextResponse.json({ error: 'Invalid request' }, { status: 400 }));
    }

    const session = await verifyToken(request.cookies.get(SESSION_COOKIE)?.value ?? '');
    if (!session) {
      return hardened(redirectTo('/login?redirect=/profile', config));
    }

    return await begin(request, 'link', '/profile', session.userId);
  } catch {
    return hardened(NextResponse.json({ error: 'Google sign-in is unavailable' }, { status: 500 }));
  }
}
