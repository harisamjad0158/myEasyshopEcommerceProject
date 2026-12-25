"use client";

import { useT } from "@/lib/i18n/client";
import { useSearchParams } from "next/navigation";

const MESSAGES: Record<string, string> = {
  cancelled: "PayPal payment was cancelled. Your order was cancelled and nothing was charged. Your cart is unchanged, so you can try again.",
  declined: "PayPal did not complete the payment. Your order was cancelled and nothing was charged. Please try again or choose cash on delivery.",
  retry: "We could not confirm your PayPal payment yet. Please check your order history in a moment before paying again.",
  review: "Your PayPal payment needs a manual check before the order can continue. Please contact us; do not pay again.",
  invalid: "That payment link is not valid.",
  error: "Something went wrong while confirming your PayPal payment. Please check your order history before paying again.",
};

/** Explains the outcome after returning from PayPal (?payment=...). */
const PaymentNotice = () => {
  const t = useT();
  const code = useSearchParams().get("payment");
  const message = code ? MESSAGES[code] : undefined;
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
      data-testid="payment-notice"
    >
      {t(message)}
    </p>
  );
};

export default PaymentNotice;
