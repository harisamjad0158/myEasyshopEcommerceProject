import CollectionTabs, { type CollectionTab } from "@/components/electronics/CollectionTabs";
import StoreProductCard from "@/components/cards/StoreProductCard";
import StateMessage from "@/components/StateMessage";
import fetchData from "@/lib/fetchDataFromApi";
import { getT } from "@/lib/i18n/server";
import { MOST_SELLING_GROUPS } from "@/lib/most-selling";
import type { AllProduct } from "@/types/product";
import Link from "next/link";
import ProductLoader from "../loader/ProductLoader";

const Header = async () => {
  const t = await getT();
  return (
    <div className="es-container mb-5">
      <p className="es-eyebrow">{t("Best sellers")}</p>
      <h2 id="most-selling-title" className="es-heading mt-1.5">
        {t("Most selling products")}
      </h2>
    </div>
  );
};

export const MostSellingSkeleton = () => (
  <section className="es-section">
    <Header />
    <div className="es-container">
      <ProductLoader count={8} />
    </div>
  </section>
);

const tabs = [{ id: "all", label: "All", href: "/shops" }, ...MOST_SELLING_GROUPS];

/** Homepage: best sellers of the whole store, one tab per product group. */
const MostSelling = async () => {
  const t = await getT();
  let groups: Record<string, AllProduct[]> | null = null;
  try {
    groups = (await fetchData.get("/products/most-selling")).data?.groups ?? null;
  } catch (error) {
    console.error("Error loading most selling products:", error);
  }

  const panels: CollectionTab[] = tabs
    .filter((tab) => groups?.[tab.id]?.length)
    .map((tab) => ({
      id: tab.id,
      label: tab.label,
      panel: (
        <>
          <div className="grid grid-cols-2 gap-3 pt-4 sm:gap-4 md:grid-cols-4 lg:gap-5">
            {groups![tab.id].map((product) => (
              <StoreProductCard key={product._id} product={product} />
            ))}
          </div>
          <div className="mt-6 text-center">
            <Link href={tab.href} className="es-link text-sm">
              {t("View all")}
              {tab.id !== "all" && <span className="sr-only">: {t(tab.label)}</span>}
            </Link>
          </div>
        </>
      ),
    }));

  return (
    <section className="es-rise es-section" aria-labelledby="most-selling-title" data-testid="most-selling">
      <Header />
      {panels.length > 0 ? (
        <CollectionTabs label="Most selling product groups" tabs={panels} />
      ) : (
        <div className="es-container">
          <StateMessage
            variant="error"
            title={t("These products couldn't be loaded")}
            description={t("Please refresh the page in a moment.")}
          />
        </div>
      )}
    </section>
  );
};

export default MostSelling;
