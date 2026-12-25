import { NextResponse } from 'next/server';

import { getPayPalConfig } from '@/lib/payments/paypal';

export const dynamic = 'force-dynamic';

/** GET /api/payments/paypal/status: whether PayPal can be offered. No secrets. */
export function GET() {
  const config = getPayPalConfig();
  return NextResponse.json(
    { enabled: Boolean(config), environment: config?.environment ?? null },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
