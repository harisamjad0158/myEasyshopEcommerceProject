import { getT } from "@/lib/i18n/server";
import fetchData from "@/lib/fetchDataFromApi";
import layoutSettings from "@/lib/layoutSettings";
import ProductCard from "./cards/ProductCard";

type RelatedProductsProps = {
  shop_category: string;
  /** Product to exclude from the list (the one being viewed). */
  excludeId?: string;
  limit?: number;
};

/**
 * Related products from the same shop, via the existing GET /api/products
 * contract (shop_category filter). Renders nothing if the request fails so
 * the product details page itself never breaks.
 */
const RelatedProducts = async ({
  shop_category,
  excludeId,
  limit = 4,
}: RelatedProductsProps) => {
  const t = await getT();
  let products: AllProduct[] = [];
  try {
    const res = await fetchData.get("/products", {
      shop_category,
      limit: String(limit + 1),
      sort: "rating:desc",
    });
    products = ((res.data?.products ?? []) as AllProduct[])
      .filter((p) => String(p._id) !== String(excludeId))
      .slice(0, limit);
  } catch (error) {
    console.error("Error loading related products:", error);
    return null;
  }

  if (products.length === 0) return null;
  const settings = layoutSettings?.[shop_category];

  return (
    <section className="border-t border-border bg-secondary" aria-labelledby="related-title">
      <div className="es-container es-section">
        <p className="es-eyebrow">{t("More from this shop")}</p>
        <h2 id="related-title" className="es-heading mt-1.5">
          {t("You may also like")}
        </h2>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4 lg:gap-5">
          {products.map((product) => (
            <ProductCard
              product={product}
              variants={settings?.productCardVariants}
              key={product._id}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default RelatedProducts;
