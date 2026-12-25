import { getT } from "@/lib/i18n/server";
import fetchData from "@/lib/fetchDataFromApi";
import type { AllProduct } from "@/types/product";
import Link from "next/link";
import ProductLoader from "../loader/ProductLoader";
import StoreProductCard from "../cards/StoreProductCard";
import StateMessage from "../StateMessage";

type ProductRailProps = {
  id: string;
  eyebrow: string;
  title: string;
  /** Query string params accepted by GET /api/products. */
  query?: Record<string, string>;
  /** Alternative endpoint returning { products } (e.g. /products/books). */
  endpoint?: string;
  viewAllHref: string;
  limit?: number;
  ratio?: "square" | "portrait";
  /** Optional editorial order: products are shown in this originalId order. */
  orderIds?: readonly string[];
  /** Inside another container (no own page margins). */
  embedded?: boolean;
};

export const ProductRailHeader = async ({
  id,
  eyebrow,
  title,
  viewAllHref,
}: Pick<ProductRailProps, "id" | "eyebrow" | "title" | "viewAllHref">) => {
  const t = await getT();
  return (
  <div className="mb-6 flex items-end justify-between gap-4">
    <div>
      <p className="es-eyebrow">{t(eyebrow)}</p>
      <h2 id={`${id}-title`} className="es-heading mt-1.5">
        {t(title)}
      </h2>
    </div>
    <Link href={viewAllHref} className="es-link shrink-0 text-sm">
      {t("View all")}
    </Link>
  </div>
);
};

export const ProductRailSkeleton = (props: Omit<ProductRailProps, "query" | "orderIds">) => (
  <section className={props.embedded ? "pt-5" : "es-container es-section"}>
    <ProductRailHeader {...props} />
    <ProductLoader count={props.limit ?? 4} />
  </section>
);

/** Server component: product section backed by an existing products API. */
const ProductRail = async ({
  id,
  eyebrow,
  title,
  query = {},
  endpoint = "/products",
  viewAllHref,
  limit = 4,
  ratio = "square",
  orderIds,
  embedded = false,
}: ProductRailProps) => {
  const t = await getT();
  let products: AllProduct[] = [];
  let failed = false;
  try {
    const res = await fetchData.get(endpoint, { limit: String(limit), ...query });
    products = (res.data?.products ?? []) as AllProduct[];
    if (orderIds) {
      const rank = (p: AllProduct) => {
        const index = orderIds.indexOf((p as { originalId?: string }).originalId ?? "");
        return index === -1 ? orderIds.length : index;
      };
      products = [...products].sort((a, b) => rank(a) - rank(b));
    }
    products = products.slice(0, limit);
  } catch (error) {
    console.error(`Error loading ${id} products:`, error);
    failed = true;
  }

  return (
    <section className={embedded ? "pt-5" : "es-container es-section"} aria-labelledby={`${id}-title`}>
      <ProductRailHeader id={id} eyebrow={t(eyebrow)} title={t(title)} viewAllHref={viewAllHref} />
      {failed ? (
        <StateMessage
          variant="error"
          title={t("These products couldn't be loaded")}
          description={t("Please refresh the page in a moment.")}
        />
      ) : products.length === 0 ? (
        <StateMessage title={t("Nothing here yet")} description={t("Check back soon for new products.")} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:gap-5">
          {products.map((product) => (
            <StoreProductCard key={product._id} product={product} ratio={ratio} />
          ))}
        </div>
      )}
    </section>
  );
};

export default ProductRail;
