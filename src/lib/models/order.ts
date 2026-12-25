import mongoose from 'mongoose';

export interface IOrderItem {
  product: string;
  quantity: number;
  price: number;
  /** Chosen size and colour, so the right variant is shipped. */
  size?: string;
  color?: string;
}

export interface IOrder {
  user: string;
  items: IOrderItem[];
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  shippingAddress: {
    fullName: string;
    address: string;
    city: string;
    postalCode: string;
    country: string;
  };
  billingAddress?: IOrder['shippingAddress'];
  subtotal?: number;
  shipping?: number;
  tax?: number;
  inventoryDeducted?: boolean;
  idempotencyKey?: string;
  requestFingerprint?: string;
  paymentMethod: string;
  paymentStatus: string;
  paypalOrderId?: string;
  paypalCaptureId?: string;
  paidAt?: Date;
  /** Removed from the customer's own order list; the record is kept. */
  hiddenByCustomer?: boolean;
}

const orderItemSchema = new mongoose.Schema<IOrderItem>({
  product: {
    type: String,
    ref: 'Product',
    required: true
  },
  quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      validate: {
        validator: Number.isSafeInteger,
        message: 'Quantity must be an integer'
      }
    },
  price: {
      type: Number,
      required: true,
      min: 0,
      max: 1000000,
      validate: {
        validator: Number.isFinite,
        message: 'Price must be finite'
      }
    },
  size: { type: String, maxlength: 60 },
  color: { type: String, maxlength: 60 }
}, { _id: false });

const orderSchema = new mongoose.Schema<IOrder>({
  user: {
    type: String,
    required: true,
    ref: 'User'
  },
  items: {
      type: [orderItemSchema],
      validate: {
        validator: (items: IOrderItem[]) =>
          items.length >= 1 &&
          items.length <= 100 &&
          new Set(items.map(item => item.product)).size
            === items.length,
        message: 'Invalid or duplicate order items'
      }
    },
  total: {
      type: Number,
      required: true,
      min: 0,
      validate: Number.isFinite
    },
  shippingAddress: {
    fullName: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    postalCode: { type: String, required: true },
    country: { type: String, required: true }
  },
  billingAddress: {
    fullName: { type: String },
    address: { type: String },
    city: { type: String },
    postalCode: { type: String },
    country: { type: String }
  },
  subtotal: {
    type: Number,
    min: 0,
    validate: Number.isFinite
  },
  shipping: {
    type: Number,
    min: 0,
    validate: Number.isFinite
  },
  tax: {
    type: Number,
    min: 0,
    validate: Number.isFinite
  },
  idempotencyKey: {
    type: String,
    maxlength: 36,
  },
  requestFingerprint: {
    type: String,
    minlength: 64,
    maxlength: 64,
  },
  inventoryDeducted: {
    type: Boolean,
    default: false
  },
  paymentMethod: {
    type: String,
    required: true
  },
  status: {
    type: String,
    required: true,
    enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    required: true,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending'
  },
  // PayPal: set by the server only (create / capture), never from client input.
  paypalOrderId: {
    type: String,
    maxlength: 36,
    match: /^[A-Z0-9]+$/,
  },
  paypalCaptureId: {
    type: String,
    maxlength: 64,
  },
  paidAt: {
    type: Date,
  },
  hiddenByCustomer: {
    type: Boolean,
  }
}, {
  timestamps: true,
    optimisticConcurrency: true
});

orderSchema.index(
  { user: 1, idempotencyKey: 1 },
  {
    unique: true,
    name: 'unique_user_checkout_request',
    partialFilterExpression: {
      idempotencyKey: { $type: 'string' },
    },
  },
);

orderSchema.index(
  { paypalOrderId: 1 },
  { unique: true, sparse: true, name: 'unique_paypal_order' },
);

const Order: mongoose.Model<IOrder> =
  (mongoose.models.Order as mongoose.Model<IOrder> | undefined) ??
  mongoose.model<IOrder>('Order', orderSchema);
export default Order;
