import type { NextRequest } from 'next/server';

import dbConnect from '@/lib/db';
import { isAuthenticated } from '@/lib/auth/utils';
import { completePayPalPayment } from '@/lib/payments/order-payments';

import { orderIdFrom, redirectTo } from '../shared';

export const dynamic = 'force-dynamic';

/**
 * GET /api/payments/paypal/return?order=<id>
 * PayPal sends the buyer back here after approval. The order id is ours; the
 * PayPal order id comes from the database, not from the query string.
 */
export async function GET(request: NextRequest) {
  const orderId = orderIdFrom(request.url);
  if (!orderId) return redirectTo('/checkout?payment=invalid');

  const auth = await isAuthenticated(request);
  if (!auth) {
    const back = `/api/payments/paypal/return?order=${orderId}`;
    return redirectTo(`/login?${new URLSearchParams({ redirect: back }).toString()}`);
  }

  try {
    await dbConnect();
    const outcome = await completePayPalPayment(auth.userId, orderId);
    if (outcome === 'paid' || outcome === 'already_paid') {
      return redirectTo(`/checkout/success?payment=paypal&order=${orderId}`);
    }
    return redirectTo(`/checkout?payment=${outcome}`);
  } catch {
    return redirectTo('/checkout?payment=error');
  }
}
