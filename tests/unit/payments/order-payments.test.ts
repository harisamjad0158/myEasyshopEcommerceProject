import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findOne: vi.fn(),
  updateOne: vi.fn(),
  findOneAndUpdate: vi.fn(),
  changeOrderStatus: vi.fn(),
  createPayPalOrder: vi.fn(),
  capturePayPalOrder: vi.fn(),
}));

vi.mock('@/lib/models/order', () => ({
  default: { findOne: mocks.findOne, updateOne: mocks.updateOne, findOneAndUpdate: mocks.findOneAndUpdate },
}));
vi.mock('@/lib/commerce/order-service', () => ({ changeOrderStatus: mocks.changeOrderStatus }));
vi.mock('@/lib/payments/paypal', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/payments/paypal')>();
  return { ...actual, createPayPalOrder: mocks.createPayPalOrder, capturePayPalOrder: mocks.capturePayPalOrder };
});

import { PayPalError } from '@/lib/payments/paypal';
import {
  cancelPayPalPayment,
  completePayPalPayment,
  startPayPalPayment,
} from '@/lib/payments/order-payments';

const USER = '65f0c0ffee0000000000aaaa';
const ORDER = '65f0c0ffee0000000000abcd';

const order = (overrides: Record<string, unknown> = {}) => ({
  _id: { toString: () => ORDER },
  total: 69.99,
  status: 'pending',
  paymentMethod: 'paypal',
  paymentStatus: 'pending',
  paypalOrderId: '5O190127TN364715T',
  ...overrides,
});

const returning = (doc: unknown) => ({ lean: vi.fn(async () => doc) });

const capture = (overrides: Record<string, unknown> = {}) => ({
  orderStatus: 'COMPLETED',
  captureId: '3C679366HH908993F',
  captureStatus: 'COMPLETED',
  currency: 'USD',
  value: '69.99',
  ...overrides,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('PAYPAL_CLIENT_ID', 'client-id');
  vi.stubEnv('PAYPAL_CLIENT_SECRET', 'client-secret');
  vi.stubEnv('APP_URL', 'https://shop.example.com');
  mocks.updateOne.mockResolvedValue({ matchedCount: 1 });
});

describe('startPayPalPayment', () => {
  it('is refused while PayPal is not configured', async () => {
    vi.stubEnv('PAYPAL_CLIENT_ID', '');
    await expect(startPayPalPayment(USER, ORDER)).rejects.toMatchObject({ status: 503 });
    expect(mocks.findOne).not.toHaveBeenCalled();
  });

  it('only starts payment for the user’s own PayPal order', async () => {
    mocks.findOne.mockReturnValue(returning(null));
    await expect(startPayPalPayment(USER, ORDER)).rejects.toMatchObject({ status: 404 });
    expect(mocks.findOne).toHaveBeenCalledWith({ _id: ORDER, user: USER });

    mocks.findOne.mockReturnValue(returning(order({ paymentMethod: 'cash on delivery' })));
    await expect(startPayPalPayment(USER, ORDER)).rejects.toMatchObject({ status: 409 });

    mocks.findOne.mockReturnValue(returning(order({ paymentStatus: 'paid' })));
    await expect(startPayPalPayment(USER, ORDER)).rejects.toMatchObject({ status: 409 });

    mocks.findOne.mockReturnValue(returning(order({ status: 'cancelled' })));
    await expect(startPayPalPayment(USER, ORDER)).rejects.toMatchObject({ status: 409 });
    expect(mocks.createPayPalOrder).not.toHaveBeenCalled();
  });

  it('charges the server-side total and binds the PayPal order id', async () => {
    mocks.findOne.mockReturnValue(returning(order({ paypalOrderId: undefined })));
    mocks.createPayPalOrder.mockResolvedValue({ paypalOrderId: '5O190127TN364715T', approveUrl: 'https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T' });

    await expect(startPayPalPayment(USER, ORDER)).resolves.toBe('https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T');
    expect(mocks.createPayPalOrder).toHaveBeenCalledWith(expect.anything(), {
      orderId: ORDER,
      total: 69.99,
      returnUrl: `https://shop.example.com/api/payments/paypal/return?order=${ORDER}`,
      cancelUrl: `https://shop.example.com/api/payments/paypal/cancel?order=${ORDER}`,
    });
    expect(mocks.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ _id: ORDER, user: USER, paymentStatus: 'pending' }),
      { $set: { paypalOrderId: '5O190127TN364715T' } },
    );
  });

  it('refuses when the order is already bound to another PayPal order', async () => {
    mocks.findOne.mockReturnValue(returning(order()));
    mocks.createPayPalOrder.mockResolvedValue({ paypalOrderId: 'OTHER1', approveUrl: 'https://www.paypal.com/x' });
    mocks.updateOne.mockResolvedValue({ matchedCount: 0 });
    await expect(startPayPalPayment(USER, ORDER)).rejects.toMatchObject({ status: 409 });
  });
});

describe('completePayPalPayment', () => {
  it('marks the order paid only after a verified capture', async () => {
    mocks.findOne.mockReturnValue(returning(order()));
    mocks.capturePayPalOrder.mockResolvedValue(capture());
    mocks.findOneAndUpdate.mockResolvedValue({ _id: ORDER });

    await expect(completePayPalPayment(USER, ORDER)).resolves.toBe('paid');
    expect(mocks.capturePayPalOrder).toHaveBeenCalledWith(expect.anything(), '5O190127TN364715T', ORDER);
    expect(mocks.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: ORDER, user: USER, paymentStatus: 'pending', paypalOrderId: '5O190127TN364715T' },
      { $set: expect.objectContaining({ paymentStatus: 'paid', status: 'processing', paypalCaptureId: '3C679366HH908993F' }) },
      { returnDocument: 'after' },
    );
  });

  it('does not capture twice for an order that is already paid', async () => {
    mocks.findOne.mockReturnValue(returning(order({ paymentStatus: 'paid' })));
    await expect(completePayPalPayment(USER, ORDER)).resolves.toBe('already_paid');
    expect(mocks.capturePayPalOrder).not.toHaveBeenCalled();
  });

  it('flags a completed capture for the wrong amount instead of marking it paid', async () => {
    mocks.findOne.mockReturnValue(returning(order()));
    mocks.capturePayPalOrder.mockResolvedValue(capture({ value: '1.00' }));
    await expect(completePayPalPayment(USER, ORDER)).resolves.toBe('review');
    expect(mocks.findOneAndUpdate).not.toHaveBeenCalled();
    expect(mocks.updateOne).toHaveBeenCalledWith(
      expect.objectContaining({ _id: ORDER, paymentStatus: 'pending' }),
      { $set: expect.objectContaining({ paymentStatus: 'failed' }) },
    );
    expect(mocks.changeOrderStatus).not.toHaveBeenCalled();
  });

  it('cancels the order and restores stock when PayPal refuses the capture', async () => {
    mocks.findOne.mockReturnValue(returning(order()));
    mocks.capturePayPalOrder.mockRejectedValue(new PayPalError('paypal_capture_failed'));
    await expect(completePayPalPayment(USER, ORDER)).resolves.toBe('declined');
    expect(mocks.changeOrderStatus).toHaveBeenCalledWith(ORDER, USER, 'user', 'cancelled');
  });

  it('keeps the order pending when the outcome is unknown', async () => {
    mocks.findOne.mockReturnValue(returning(order()));
    mocks.capturePayPalOrder.mockRejectedValue(new PayPalError('paypal_request_failed'));
    await expect(completePayPalPayment(USER, ORDER)).resolves.toBe('retry');

    mocks.capturePayPalOrder.mockResolvedValue(capture({ captureStatus: 'PENDING' }));
    await expect(completePayPalPayment(USER, ORDER)).resolves.toBe('retry');
    expect(mocks.changeOrderStatus).not.toHaveBeenCalled();
    expect(mocks.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('refuses an order that never started PayPal payment', async () => {
    mocks.findOne.mockReturnValue(returning(order({ paypalOrderId: undefined })));
    await expect(completePayPalPayment(USER, ORDER)).rejects.toMatchObject({ status: 409 });
    expect(mocks.capturePayPalOrder).not.toHaveBeenCalled();
  });
});

describe('cancelPayPalPayment', () => {
  it('cancels a pending order through the stock-restoring status change', async () => {
    mocks.findOne.mockReturnValue(returning(order()));
    await cancelPayPalPayment(USER, ORDER);
    expect(mocks.changeOrderStatus).toHaveBeenCalledWith(ORDER, USER, 'user', 'cancelled');
    expect(mocks.updateOne).toHaveBeenCalledWith(
      { _id: ORDER, user: USER, paymentStatus: 'pending' },
      { $set: { paymentStatus: 'failed' } },
    );
  });

  it('never cancels a paid order', async () => {
    mocks.findOne.mockReturnValue(returning(order({ paymentStatus: 'paid', status: 'processing' })));
    await expect(cancelPayPalPayment(USER, ORDER)).rejects.toMatchObject({ status: 409 });
    expect(mocks.changeOrderStatus).not.toHaveBeenCalled();
  });
});
