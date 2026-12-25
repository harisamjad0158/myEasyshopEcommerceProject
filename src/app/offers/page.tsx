import { getT } from "@/lib/i18n/server";
import StoreProductCard from "@/components/cards/StoreProductCard";
import StateMessage from "@/components/StateMessage";
import fetchData from "@/lib/fetchDataFromApi";
import type { AllProduct } from "@/types/product";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Offers | EasyShop",
  description: "Products currently priced below their previous listed price.",
};

export const dynamic = "force-dynamic";

/**
 * Offers are derived only from catalogue data: a product appears here when its
 * stored previous price (oldPrice) is higher than its current price.
 */
const OffersPage = async () => {
  const t = await getT();
  let products: AllProduct[] = [];
  let failed = false;
  try {
    const res = await fetchData.get("/products", { limit: "100", sort: "sales:desc" });
    products = ((res.data?.products ?? []) as AllProduct[]).filter(
      (p) => typeof p.oldPrice === "number" && p.oldPrice > p.price
    );
  } catch (error) {
    console.error("Error loading offers:", error);
    failed = true;
  }

  return (
    <section className="offer-page pb-16">
      <div className="border-b border-border bg-secondary">
        <div className="es-container py-9">
          <p className="es-eyebrow">{t("Offers")}</p>
          <h1 className="mt-2 text-3xl font-semibold md:text-4xl">{t("Price drops")}</h1>
          <p className="mt-1.5 max-w-2xl text-foreground/70">
            {t("Products currently priced below their previous listed price. The crossed-out amount is the earlier price recorded for each product.")}
          </p>
        </div>
      </div>

      <div className="es-container pt-8">
        {failed ? (
          <StateMessage
            variant="error"
            title={t("Offers couldn't be loaded")}
            description={t("Please try again in a moment.")}
            action={{ label: t("Try again"), href: "/offers" }}
          />
        ) : products.length === 0 ? (
          <StateMessage
            title={t("No price drops right now")}
            action={{ label: t("Browse all shops"), href: "/shops" }}
          />
        ) : (
          <>
            <p className="mb-4 text-sm text-muted-foreground">
              {products.length} {t("products")}
            </p>
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
              {products.map((product) => (
                <StoreProductCard key={product._id} product={product} />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default OffersPage;
