import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import dbConnect from '@/lib/db';
import { apiError } from '@/lib/api/errors';
import { requireAuth } from '@/lib/auth/utils';
import { PaymentError, startPayPalPayment } from '@/lib/payments/order-payments';
import { PayPalError, appBaseUrl } from '@/lib/payments/paypal';
import { orderIdSchema } from '@/lib/validation/commerce';

import { noStore } from '../shared';

export const dynamic = 'force-dynamic';

const bodySchema = z.strictObject({ orderId: orderIdSchema });

/**
 * POST /api/payments/paypal/create  { orderId }
 * Starts PayPal payment for the signed-in user's own unpaid PayPal order and
 * returns the paypal.com approval URL. JSON only, same origin only.
 */
export async function POST(request: NextRequest) {
  try {
    if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) {
      return noStore(apiError('JSON body required', 415));
    }
    const origin = request.headers.get('origin');
    if (origin && origin !== appBaseUrl()) {
      return noStore(apiError('Invalid request origin', 403));
    }

    const auth = await requireAuth(request);
    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) return noStore(apiError('Invalid payment request', 400));

    await dbConnect();
    const approveUrl = await startPayPalPayment(auth.userId, parsed.data.orderId);
    return noStore(NextResponse.json({ approveUrl }));
  } catch (error) {
    if (error instanceof PaymentError) return noStore(apiError(error.message, error.status));
    if (error instanceof PayPalError) return noStore(apiError('PayPal is unavailable right now', 502));
    if (error instanceof Error && error.message === 'Authentication required') {
      return noStore(apiError('Authentication required', 401));
    }
    if (error instanceof SyntaxError) return noStore(apiError('Invalid JSON payload', 400));
    return noStore(apiError('Internal Server Error', 500));
  }
}
