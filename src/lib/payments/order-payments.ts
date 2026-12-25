import Order from '@/lib/models/order';
import { changeOrderStatus } from '@/lib/commerce/order-service';
import {
  PAYPAL_METHOD,
  PayPalError,
  appBaseUrl,
  capturePayPalOrder,
  createPayPalOrder,
  getPayPalConfig,
  verifyCapture,
} from '@/lib/payments/paypal';

export class PaymentError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'PaymentError';
  }
}

type PayableOrder = {
  _id: { toString(): string };
  total: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  paypalOrderId?: string;
};

async function loadOwnOrder(userId: string, orderId: string): Promise<PayableOrder> {
  const order = (await Order.findOne({ _id: orderId, user: userId }).lean()) as PayableOrder | null;
  if (!order) throw new PaymentError('Order not found', 404);
  if (order.paymentMethod !== PAYPAL_METHOD) throw new PaymentError('Order is not a PayPal order', 409);
  return order;
}

/**
 * Starts PayPal payment for one of the user's own unpaid PayPal orders and
 * returns the paypal.com approval URL.
 */
export async function startPayPalPayment(userId: string, orderId: string): Promise<string> {
  const config = getPayPalConfig();
  if (!config) throw new PaymentError('PayPal is not configured', 503);

  const order = await loadOwnOrder(userId, orderId);
  if (order.paymentStatus === 'paid') throw new PaymentError('Order is already paid', 409);
  if (order.status !== 'pending' || order.paymentStatus !== 'pending') {
    throw new PaymentError('Order can no longer be paid', 409);
  }

  const id = order._id.toString();
  const base = appBaseUrl();
  const { paypalOrderId, approveUrl } = await createPayPalOrder(config, {
    orderId: id,
    total: order.total,
    returnUrl: `${base}/api/payments/paypal/return?order=${id}`,
    cancelUrl: `${base}/api/payments/paypal/cancel?order=${id}`,
  });

  // Bind the PayPal order to ours once; a different PayPal order is refused.
  const bound = await Order.updateOne(
    {
      _id: id,
      user: userId,
      paymentStatus: 'pending',
      $or: [{ paypalOrderId: { $exists: false } }, { paypalOrderId: null }, { paypalOrderId }],
    },
    { $set: { paypalOrderId } },
  );
  if (bound.matchedCount !== 1) throw new PaymentError('Order changed. Refresh and retry.', 409);
  return approveUrl;
}

export type PayPalOutcome = 'paid' | 'already_paid' | 'declined' | 'review' | 'retry';

/**
 * Called when the buyer returns from PayPal: captures the payment and marks the
 * order paid only after the capture is verified (status, amount, currency).
 */
export async function completePayPalPayment(userId: string, orderId: string): Promise<PayPalOutcome> {
  const config = getPayPalConfig();
  if (!config) throw new PaymentError('PayPal is not configured', 503);

  const order = await loadOwnOrder(userId, orderId);
  if (order.paymentStatus === 'paid') return 'already_paid';
  if (!order.paypalOrderId || order.paymentStatus !== 'pending' || order.status !== 'pending') {
    throw new PaymentError('Order can no longer be paid', 409);
  }

  let capture;
  try {
    capture = await capturePayPalOrder(config, order.paypalOrderId, order._id.toString());
  } catch (error) {
    if (error instanceof PayPalError && error.code === 'paypal_capture_failed') {
      // PayPal refused the capture (declined, not approved): release the stock.
      await cancelPayPalPayment(userId, orderId);
      return 'declined';
    }
    // Network error or timeout: PayPal may still have captured. Leave the order
    // pending; returning to the same URL retries safely (idempotent request id).
    return 'retry';
  }

  if (!verifyCapture(capture, order.total)) {
    if (capture.captureStatus === 'COMPLETED') {
      // Money moved but not for the expected amount: never mark paid, flag it.
      await Order.updateOne(
        { _id: orderId, user: userId, paymentStatus: 'pending' },
        { $set: { paymentStatus: 'failed', ...(capture.captureId ? { paypalCaptureId: capture.captureId } : {}) } },
      );
      return 'review';
    }
    if (capture.captureStatus === 'PENDING') return 'retry';
    await cancelPayPalPayment(userId, orderId);
    return 'declined';
  }

  const updated = await Order.findOneAndUpdate(
    { _id: orderId, user: userId, paymentStatus: 'pending', paypalOrderId: order.paypalOrderId },
    {
      $set: {
        paymentStatus: 'paid',
        status: 'processing',
        paypalCaptureId: capture.captureId,
        paidAt: new Date(),
      },
    },
    { returnDocument: 'after' },
  );
  if (updated) return 'paid';

  const current = (await Order.findOne({ _id: orderId, user: userId }).lean()) as PayableOrder | null;
  return current?.paymentStatus === 'paid' ? 'already_paid' : 'review';
}

/** Buyer cancelled on PayPal: cancel the unpaid order and restore its stock. */
export async function cancelPayPalPayment(userId: string, orderId: string): Promise<void> {
  const order = await loadOwnOrder(userId, orderId);
  if (order.paymentStatus === 'paid') throw new PaymentError('Order is already paid', 409);
  if (order.status === 'pending') {
    await changeOrderStatus(orderId, userId, 'user', 'cancelled');
  }
  await Order.updateOne(
    { _id: orderId, user: userId, paymentStatus: 'pending' },
    { $set: { paymentStatus: 'failed' } },
  );
}
