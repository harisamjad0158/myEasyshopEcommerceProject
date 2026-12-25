"use client";

import { useT } from "@/lib/i18n/client";
import { MapPin, ShoppingBag, Wallet } from "lucide-react";

const steps = [
  { Icon: ShoppingBag, title: "1. Choose", text: "Add what you like to your cart." },
  { Icon: MapPin, title: "2. Tell us where", text: "Sign in and enter your address." },
  { Icon: Wallet, title: "3. Pay on delivery", text: "Pay in cash when it arrives." },
];

/** Homepage: how ordering works. */
const HowToOrder = () => {
  const t = useT();
  return (
  <section className="es-container pt-5" aria-labelledby="how-to-order-title">
    <h2 id="how-to-order-title" className="sr-only">
      {t("How to order")}
    </h2>
    <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-card sm:grid-cols-3 sm:p-5">
      {steps.map(({ Icon, title, text }) => (
        <div key={title} className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-soft">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold">{t(title)}</p>
            <p className="text-sm text-foreground/70">{t(text)}</p>
          </div>
        </div>
      ))}
    </div>
  </section>
);
};

export default HowToOrder;
