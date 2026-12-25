import { NextResponse } from 'next/server';

import { isGoogleConfigured } from '@/lib/auth/google';

export const dynamic = 'force-dynamic';

/** GET /api/auth/google/status: whether Google sign-in is available (no secrets). */
export function GET() {
  return NextResponse.json(
    { enabled: isGoogleConfigured() },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
