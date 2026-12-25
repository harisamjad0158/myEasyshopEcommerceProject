"use client";

import { useT } from "@/lib/i18n/client";
import { removeFromCart } from "@/lib/features/cart/cartSlice";
import { useAppSelector } from "@/lib/hooks";
import { totalPrice } from "@/lib/utils";
import { formatPrice } from "@/lib/storefront";
import { resolveOrderProductIds } from "@/lib/commerce/resolve-order-product-ids";
import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useIsClient } from "@/lib/use-is-client";
import { useEffect, useRef, useState } from "react";

import {
  getCheckoutKey,
  clearCheckoutKey,
} from "@/lib/commerce/browser-checkout";
import { HiMiniXMark } from "react-icons/hi2";
import { useDispatch } from "react-redux";
import Skeleton from "../loader/Skeleton";
import { Button } from "../ui/button";

const COD = "cash on delivery";
const PAYPAL = "paypal";

/** Only a paypal.com https URL is ever followed for payment. */
const isPayPalUrl = (href: unknown): href is string => {
  if (typeof href !== "string") return false;
  try {
    const url = new URL(href);
    return url.protocol === "https:" && (url.hostname === "paypal.com" || url.hostname.endsWith(".paypal.com"));
  } catch {
    return false;
  }
};

type Address = Record<string, string>;

/** Form field names as the shopper sees them. */
const FIELD_LABELS: Record<string, string> = {
  title: "full name",
  zip: "postal code",
  streetAddress: "street address",
};

interface OrderSummeryProps {
  shippingData: Address | null;
  billingData: Address | null;
  /** Asks the page to show the address that still needs input. */
  onAddressNeeded?: (type: "billing" | "shipping") => void;
}

type SummaryItem = { image?: string[] | string };

const OrderSummery = ({ shippingData, billingData, onAddressNeeded }: OrderSummeryProps) => {
  const t = useT();
  const [selectedMethod, setSelectedMethod] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const submissionLock = useRef(false);
  const isClient = useIsClient();
  const router = useRouter();
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});
  const { cartItems } = useAppSelector((state) => state.cartSlice);
  const dispatch = useDispatch();
  // null while checking; PayPal is offered only when the server is configured.
  const [paypalEnabled, setPaypalEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => fetch("/api/payments/paypal/status", { cache: "no-store" }))
      .then((res) => (res?.ok ? res.json() : null))
      .then((data) => {
        if (active) setPaypalEnabled(data?.enabled === true);
      })
      .catch(() => {
        if (active) setPaypalEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const getImageSrc = (item: SummaryItem) => {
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
        onAddressNeeded?.(billingData ? "shipping" : "billing");
        throw new Error('Please fill in both shipping and billing addresses');
      }


      // Validate addresses
      const validateAddress = (address: Address, type: "billing" | "shipping") => {
        const missingFields = Object.entries(address)
          .filter((entry) => !entry[1])
          .map(([key]) => FIELD_LABELS[key] ?? key);

        if (missingFields.length > 0) {
          onAddressNeeded?.(type);
          throw new Error(t('Please fill in the following {type} fields: {fields}', { type: t(type), fields: missingFields.map((field) => t(field)).join(', ') }));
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
          price: item.price,
          ...(item.selectedSize ? { size: item.selectedSize } : {}),
          ...(item.selectedColor ? { color: item.selectedColor } : {}),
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
          ...(item.size ? { size: item.size } : {}),
          ...(item.color ? { color: item.color } : {}),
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

      if (selectedMethod === PAYPAL) {
        // The order exists (stock reserved); now hand over to PayPal. The cart
        // is kept until PayPal confirms the payment.
        const orderId = data?.order?._id;
        const payment = await fetch('/api/payments/paypal/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId }),
        });
        const paymentData = await payment.json().catch(() => ({}));
        if (!payment.ok || !isPayPalUrl(paymentData.approveUrl)) {
          throw new Error(paymentData.error || 'PayPal is unavailable right now. Your order was not paid.');
        }
        clearCheckoutKey();
        window.location.assign(paymentData.approveUrl);
        return;
      }

      clearCheckoutKey();

      // Clear cart and redirect on success
      cartItems.forEach(item => dispatch(removeFromCart(item._id)));
      router.push('/checkout/success');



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


  return isClient ? (
    <AnimatePresence>
      <div className="order-summery">
        <h2 className="mb-4 text-lg font-semibold">{t("Order summary")}</h2>
        <div className="pb-2">
          {cartItems.length <= 0 && (
            <div className="rounded-xl bg-secondary px-4 py-8 text-center" data-testid="checkout-empty">
              <p className="font-medium">{t("Your cart is empty")}</p>
              <Link href="/shops" className="es-link mt-2 inline-block text-sm">
                {t("Browse shops")}
              </Link>
            </div>
          )}
          <ul className="divide-y divide-border">
          {cartItems.map((item) => (
            <m.li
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
                      <span className="text-[10px] text-muted-foreground">{t("No image")}</span>
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${item._id}`}
                    className="line-clamp-1 text-sm font-medium hover:underline"
                  >
                    {t(item.title)}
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
                  aria-label={t("Remove {title} from order", { title: t(item.title) })}
                >
                  <HiMiniXMark aria-hidden="true" />
                </button>
            </m.li>
          ))}
          </ul>
        </div>

        {cartItems.length > 0 && (
          <fieldset className="border-t border-border pb-5 pt-4">
            <legend className="sr-only">{t("Payment method")}</legend>
            <p className="mb-3 text-sm font-semibold">{t("Payment method")}</p>
            <div className="grid gap-2">
              {[
                {
                  value: COD,
                  title: "Cash on delivery",
                  note: "Pay in cash when your order arrives",
                  testId: "payment-cod",
                  disabled: false,
                },
                {
                  value: PAYPAL,
                  title: "PayPal",
                  note:
                    paypalEnabled === false
                      ? "PayPal is not available on this server yet"
                      : "Pay securely with your PayPal account",
                  testId: "payment-paypal",
                  disabled: paypalEnabled !== true,
                },
              ].map((method) => {
                const checked = method.value === selectedMethod;
                return (
                  <label
                    key={method.value}
                    className={`flex items-center gap-3 rounded-xl border p-4 transition-colors ${
                      method.disabled
                        ? "cursor-not-allowed border-border opacity-60"
                        : checked
                          ? "cursor-pointer border-ink bg-brand-soft"
                          : "cursor-pointer border-border hover:border-foreground/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      value={method.value}
                      checked={checked}
                      disabled={method.disabled}
                      onChange={() => handleSelectMethod(method.value)}
                      className="h-4 w-4 accent-[#1F2937]"
                      data-testid={method.testId}
                    />
                    <span>
                      <span className="block text-sm font-semibold">{t(method.title)}</span>
                      <span className="block text-xs text-foreground/70">{method.note}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
        <dl className="flex flex-col gap-2.5 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-foreground/70">{t("Subtotal")}</dt>
            <dd className="font-medium">{formatPrice(totalPrice(cartItems))}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-foreground/70">{t("Shipping")}</dt>
            <dd>{formatPrice(10)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-foreground/70">{t("Tax")}</dt>
            <dd>{formatPrice(10)}</dd>
          </div>
          <div className="mt-1 flex justify-between border-t border-border pt-3 text-base font-semibold">
            <dt>{t("Total")}</dt>
            <dd data-testid="checkout-total">{formatPrice(totalPrice(cartItems) + 10 + 10)}</dd>
          </div>
        </dl>
        {errorMessage && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
            data-testid="checkout-error"
          >
            {t(errorMessage)}
          </p>
        )}
        <Button
          type="button"
          disabled={isSubmitting || cartItems.length <= 0 || selectedMethod === ""}
          className="mt-5 h-12 w-full text-base"
          onClick={placeOrder}
          data-testid="place-order"
        >
          {isSubmitting
            ? selectedMethod === PAYPAL
              ? t("Redirecting to PayPal…")
              : t("Placing order…")
            : selectedMethod === PAYPAL
              ? t("Continue to PayPal")
              : t("Place order")}
        </Button>
        {cartItems.length > 0 && selectedMethod === "" && (
          <p className="mt-2 text-center text-xs text-foreground/70">
            {t("Select a payment method to place your order.")}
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
