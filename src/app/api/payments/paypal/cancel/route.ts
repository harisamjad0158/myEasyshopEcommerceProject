import type { NextRequest } from 'next/server';

import dbConnect from '@/lib/db';
import { isAuthenticated } from '@/lib/auth/utils';
import { cancelPayPalPayment } from '@/lib/payments/order-payments';

import { orderIdFrom, redirectTo } from '../shared';

export const dynamic = 'force-dynamic';

/**
 * GET /api/payments/paypal/cancel?order=<id>
 * The buyer cancelled on PayPal: the unpaid order is cancelled and its stock
 * released. The cart in the browser is kept so the buyer can try again.
 */
export async function GET(request: NextRequest) {
  const orderId = orderIdFrom(request.url);
  if (!orderId) return redirectTo('/checkout?payment=invalid');

  const auth = await isAuthenticated(request);
  if (!auth) return redirectTo('/login?redirect=%2Fcheckout');

  try {
    await dbConnect();
    await cancelPayPalPayment(auth.userId, orderId);
    return redirectTo('/checkout?payment=cancelled');
  } catch {
    return redirectTo('/checkout?payment=error');
  }
}
