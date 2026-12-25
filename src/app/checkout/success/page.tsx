import { getT } from "@/lib/i18n/server";
import { Button } from "@/components/ui/button";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import PaidCartReset from "@/components/checkout/PaidCartReset";

type SuccessProps = { searchParams: Promise<{ payment?: string }> };

const CheckoutSuccessPage = async ({ searchParams }: SuccessProps) => {
  const t = await getT();
  const paidWithPayPal = (await searchParams).payment === "paypal";
  return (
    <div className="bg-secondary">
      <div className="es-container flex min-h-[60vh] items-center justify-center py-16">
        <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-card sm:p-10">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-soft">
            <CheckCircle2 className="h-8 w-8 text-success" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold sm:text-3xl">
            {t("Order placed successfully")}
          </h1>
          <p className="mt-2 text-foreground/70">
            {paidWithPayPal
              ? t("Thank you for your purchase. Your PayPal payment was received and your order is being processed.")
              : t("Thank you for your purchase. Your order has been received and is being processed. You'll pay in cash on delivery.")}
          </p>
          <Suspense fallback={null}>
            <PaidCartReset />
          </Suspense>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button asChild>
              <Link href="/profile/orders">{t("View my orders")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">{t("Continue shopping")}</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutSuccessPage;
