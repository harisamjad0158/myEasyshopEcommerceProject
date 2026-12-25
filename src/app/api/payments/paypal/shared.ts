import { NextResponse } from 'next/server';

import { orderIdSchema } from '@/lib/validation/commerce';

/** Relative 303 redirect (never built from the Host header), not cacheable. */
export function redirectTo(path: string): NextResponse {
  return noStore(new NextResponse(null, { status: 303, headers: { Location: path } }));
}

export function noStore(response: NextResponse): NextResponse {
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}

export function orderIdFrom(url: string): string | null {
  const parsed = orderIdSchema.safeParse(new URL(url).searchParams.get('order'));
  return parsed.success ? parsed.data : null;
}
