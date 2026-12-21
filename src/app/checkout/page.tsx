"use client";

import OrderSummery from "@/components/checkout/OrderSummery";
import BillingAddressForm from "@/components/forms/BillingAddressForm";
import ShippingAddressForm from "@/components/forms/ShippingAddressForm";
import { cn } from "@/lib/utils";
import { Check, ChevronRight, Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const steps = [
  { key: "billing", title: "Billing address" },
  { key: "shipping", title: "Shipping address" },
] as const;

type StepKey = (typeof steps)[number]["key"];
type AddressData = Record<string, string> | null;

const CheckoutPage = () => {
  const [activeForm, setActiveForm] = useState<StepKey>("billing");
  const [formData, setFormData] = useState<{
    shipping: AddressData;
    billing: AddressData;
  }>({ shipping: null, billing: null });

  const updateFormData = (type: "shipping" | "billing", data: AddressData) => {
    setFormData((prev) => ({
      ...prev,
      [type]: data,
    }));
  };

  return (
    <div className="checkout-page bg-secondary">
      <div className="es-container pb-16 pt-6">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1.5 text-sm text-foreground/70">
            <li>
              <Link href="/" className="hover:text-foreground">
                Home
              </Link>
            </li>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <li aria-current="page" className="font-medium text-foreground">
              Checkout
            </li>
          </ol>
        </nav>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-3xl font-semibold">Checkout</h1>
          <p className="flex items-center gap-1.5 text-sm text-foreground/70">
            <Lock className="h-4 w-4" aria-hidden="true" />
            Signed-in checkout
          </p>
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_400px]">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-8">
            <div
              className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-secondary p-1"
              role="tablist"
              aria-label="Checkout steps"
            >
              {steps.map((step, i) => {
                const active = activeForm === step.key;
                const done = Boolean(formData[step.key]);
                return (
                  <button
                    type="button"
                    role="tab"
                    id={`tab-${step.key}`}
                    aria-selected={active}
                    aria-controls={`panel-${step.key}`}
                    key={step.key}
                    className={cn(
                      "flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-background text-foreground shadow-card"
                        : "text-foreground/70 hover:text-foreground"
                    )}
                    onClick={() => setActiveForm(step.key)}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold",
                        done
                          ? "bg-primary text-primary-foreground"
                          : active
                            ? "bg-ink text-background"
                            : "bg-border text-foreground"
                      )}
                      aria-hidden="true"
                    >
                      {done ? <Check className="h-3 w-3" /> : i + 1}
                    </span>
                    {step.title}
                  </button>
                );
              })}
            </div>

            {/* Both forms stay mounted so switching tabs keeps entered values. */}
            <div
              role="tabpanel"
              id="panel-billing"
              aria-labelledby="tab-billing"
              hidden={activeForm !== "billing"}
            >
              <BillingAddressForm
                onFormDataChange={(data) => updateFormData("billing", data)}
              />
            </div>
            <div
              role="tabpanel"
              id="panel-shipping"
              aria-labelledby="tab-shipping"
              hidden={activeForm !== "shipping"}
            >
              <ShippingAddressForm
                onFormDataChange={(data) => updateFormData("shipping", data)}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-7 lg:sticky lg:top-[150px]">
            <OrderSummery
              shippingData={formData.shipping}
              billingData={formData.billing}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
