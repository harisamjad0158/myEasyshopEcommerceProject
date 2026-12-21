"use client";

import { removeFromCart } from "@/lib/features/cart/cartSlice";
import { useAppSelector } from "@/lib/hooks";
import { totalPrice } from "@/lib/utils";
import { formatPrice } from "@/lib/storefront";
import { resolveOrderProductIds } from "@/lib/commerce/resolve-order-product-ids";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  getCheckoutKey,
  clearCheckoutKey,
} from "@/lib/commerce/browser-checkout";
import { HiMiniXMark } from "react-icons/hi2";
import { useDispatch } from "react-redux";
import Skeleton from "../loader/Skeleton";
import { Button } from "../ui/button";

const paymentMethods = [
  {
    title: "cash on delivery",
  },
];

interface OrderSummeryProps {
  shippingData: any;
  billingData: any;
}

const OrderSummery = ({ shippingData, billingData }: OrderSummeryProps) => {
  const [selectedMethod, setSelectedMethod] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const submissionLock = useRef(false);
  const [isClient, setIsClient] = useState(false);
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const { cartItems } = useAppSelector((state) => state.cartSlice);
  const dispatch = useDispatch();

  const getImageSrc = (item: any) => {
    if (!item.image) return '/placeholder.jpg';
    if (Array.isArray(item.image) && item.image.length > 0) {
      return item.image[0].startsWith('/') ? item.image[0] : `/${item.image[0]}`;
    }
    if (typeof item.image === 'string') {
      return item.image.startsWith('/') ? item.image : `/${item.image}`;
    }
    return '/placeholder.jpg';
  };

  const handleSelectMethod = (title: string) => {
    setSelectedMethod(title);
  };

  const placeOrder = async () => {
    if (submissionLock.current) return;

    submissionLock.current = true;
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      if (!selectedMethod) {
        throw new Error('Please select a payment method');
      }

      if (!shippingData || !billingData) {
        throw new Error('Please fill in both shipping and billing addresses');
      }


      // Validate addresses
      const validateAddress = (address: any, type: string) => {
        const missingFields = Object.entries(address)
          .filter(([_, value]) => !value)
          .map(([key]) => key);

        if (missingFields.length > 0) {
          throw new Error(`Please fill in the following ${type} fields: ${missingFields.join(', ')}`);
        }
      };

      validateAddress(shippingData, 'shipping');
      validateAddress(billingData, 'billing');


      // The order API expects catalogue ids (originalId); the cart holds _id.
      const productIds = await resolveOrderProductIds(
        cartItems.map(item => String(item._id)),
      );

      const orderData = {
        shippingAddress: shippingData,
        billingAddress: billingData,
        paymentMethod: selectedMethod,
        items: cartItems.map(item => ({
          productId: productIds.get(String(item._id)) as string,
          quantity: item.amount || 1,
          price: item.price
        })),
        total: totalPrice(cartItems) + 20 // Including shipping and tax
      };


      const requestKey = await getCheckoutKey({
        shippingAddress: orderData.shippingAddress,
        billingAddress: orderData.billingAddress,
        paymentMethod: orderData.paymentMethod,
        items: orderData.items.map(item => ({
          productId: String(item.productId),
          quantity: item.quantity,
        })).sort((a, b) =>
          String(a.productId).localeCompare(String(b.productId))
        ),
      });

      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': requestKey,
        },
        body: JSON.stringify(orderData),
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to place order');
      }

      clearCheckoutKey();

      // Clear cart and redirect on success
      cartItems.forEach(item => dispatch(removeFromCart(item._id)));
      window.location.href = '/checkout/success';



    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Failed to place order'
      );
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    setIsClient(true);
  }, []);

  return isClient ? (
    <AnimatePresence>
      <div className="order-summery">
        <h2 className="mb-4 text-lg font-semibold">Order summary</h2>
        <div className="pb-2">
          {cartItems.length <= 0 && (
            <div className="rounded-xl bg-secondary px-4 py-8 text-center" data-testid="checkout-empty">
              <p className="font-medium">Your cart is empty</p>
              <Link href="/shops" className="es-link mt-2 inline-block text-sm">
                Browse shops
              </Link>
            </div>
          )}
          <ul className="divide-y divide-border">
          {cartItems.map((item) => (
            <motion.li
              layout
              key={item._id}
              className="flex items-center gap-3 py-3"
            >
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-secondary">
                  {!imageErrors[item._id] ? (
                    <Image
                      src={getImageSrc(item)}
                      alt=""
                      fill
                      sizes="56px"
                      className="es-product-img object-contain p-1"
                      onError={() => {
                        setImageErrors(prev => ({ ...prev, [item._id]: true }));
                      }}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <span className="text-[10px] text-muted-foreground">No image</span>
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item._id}`}
                    className="line-clamp-1 text-sm font-medium hover:underline"
                  >
                    {item.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {formatPrice(item.price)} × {item.amount || 1}
                  </p>
                </div>
                <p className="text-sm font-semibold">
                  {formatPrice((item.price || 0) * (item.amount || 1))}
                </p>
                <button
                  type="button"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                  onClick={() => dispatch(removeFromCart(item._id))}
                  aria-label={`Remove ${item.title} from order`}
                >
                  <HiMiniXMark aria-hidden="true" />
                </button>
            </motion.li>
          ))}
          </ul>
        </div>

        {cartItems.length > 0 && (
          <fieldset className="border-t border-border pb-5 pt-4">
            <legend className="sr-only">Payment method</legend>
            <p className="mb-3 text-sm font-semibold">Payment method</p>
            <div className="grid gap-2">
              {paymentMethods.map((method) => {
                const checked = method.title === selectedMethod;
                return (
                  <label
                    key={method.title}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition-colors ${
                      checked ? "border-ink bg-brand-soft" : "border-border hover:border-foreground/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      value={method.title}
                      checked={checked}
                      onChange={() => handleSelectMethod(method.title)}
                      className="h-4 w-4 accent-[#1F2937]"
                      data-testid="payment-cod"
                    />
                    <span>
                      <span className="block text-sm font-semibold">Cash on delivery</span>
                      <span className="block text-xs text-foreground/70">Pay when your order arrives</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
        <dl className="flex flex-col gap-2.5 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-foreground/70">Subtotal</dt>
            <dd className="font-medium">{formatPrice(totalPrice(cartItems))}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-foreground/70">Shipping</dt>
            <dd>{formatPrice(10)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-foreground/70">Tax</dt>
            <dd>{formatPrice(10)}</dd>
          </div>
          <div className="mt-1 flex justify-between border-t border-border pt-3 text-base font-semibold">
            <dt>Total</dt>
            <dd data-testid="checkout-total">{formatPrice(totalPrice(cartItems) + 10 + 10)}</dd>
          </div>
        </dl>
        {errorMessage && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
            data-testid="checkout-error"
          >
            {errorMessage}
          </p>
        )}
        <Button
          type="button"
          disabled={isSubmitting || cartItems.length <= 0 || selectedMethod === ""}
          className="mt-5 h-12 w-full text-base"
          onClick={placeOrder}
          data-testid="place-order"
        >
          {isSubmitting ? "Placing order…" : "Place order"}
        </Button>
        {cartItems.length > 0 && selectedMethod === "" && (
          <p className="mt-2 text-center text-xs text-foreground/70">
            Select a payment method to place your order.
          </p>
        )}
      </div>
    </AnimatePresence>
  ) : (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-7 rounded-2xl w-full max-[200px]" />
      {[...Array(5)].map((_, i) => (
        <Skeleton key={i} className="h-14 rounded-lg w-full" />
      ))}

      <Skeleton className="h-7 rounded-lg w-full max-[150px] mx-auto py-4" />

      {[...Array(4)].map((_, i) => (
        <div className="flex justify-between items-center" key={i}>
          <Skeleton className="h-5 rounded-lg w-16" />
          <Skeleton className="h-5 rounded-lg w-10" />
        </div>
      ))}
    </div>
  );
};

export default OrderSummery;
