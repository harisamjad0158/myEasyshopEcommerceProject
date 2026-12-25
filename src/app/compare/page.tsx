import { getT } from "@/lib/i18n/server";
import type { Metadata } from "next";
import ComparePageClient from "./ComparePageClient";

export const metadata: Metadata = {
  title: "Compare products | EasyShop",
  robots: { index: false },
};

const ComparePage = async () => {
  const t = await getT();
  return (
  <div className="pb-16">
    <div className="border-b border-border bg-secondary">
      <div className="es-container py-7 md:py-9">
        <p className="es-eyebrow">{t("Compare")}</p>
        <h1 className="mt-2 text-3xl font-semibold md:text-4xl">{t("Compare products")}</h1>
        <p className="mt-1.5 text-foreground/70">
          {t("Up to four similar products side by side. Rows that differ are highlighted.")}
        </p>
      </div>
    </div>
    <div className="es-container">
      <ComparePageClient />
    </div>
  </div>
);
};

export default ComparePage;
