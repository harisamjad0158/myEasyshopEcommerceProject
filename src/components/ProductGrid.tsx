import { getT } from "@/lib/i18n/server";
import { buildProductQuery } from "@/lib/validation/product-query";
import fetchData from "@/lib/fetchDataFromApi";
import layoutSettings from "@/lib/layoutSettings";
import NoProductFound from "./NoProductFound";
import Paginations from "./Paginations";
import ProductCard from "./cards/ProductCard";
import StateMessage from "./StateMessage";
import type { AllProduct } from "@/types/product";
import { ELECTRONICS_SLUG, electronicsCategoryLabel } from "@/lib/electronics";

type CategoryPageProps = {
  searchParams: SearchParamsType;
  params: {
    category: string;
    shop: string;
  };
};

const ProductGrid = async ({ params, searchParams }: CategoryPageProps) => {
  const t = await getT();
  const { shop, category } = params;
  const queryParams = buildProductQuery(searchParams, shop, category);
  const searchTerm = typeof searchParams?.q === "string" ? searchParams.q : "";

  let products: AllProduct[] = [];
  let totalCount = 0;
  let currentPage = Number(queryParams.page);
  let totalPages = 0;

  try {
    const res = await fetchData.get("/products", queryParams);
    products = (res.data?.products || []) as AllProduct[];
    totalCount = res.data?.pagination?.total ?? 0;
    currentPage = res.data?.pagination?.page ?? currentPage;
    totalPages = res.data?.pagination?.pages ?? 0;
  } catch (error) {
    console.error("Error fetching products:", error);
    return (
      <StateMessage
        variant="error"
        className="mt-6"
        title={t("We couldn't load products")}
        description={t("The product service didn't respond. Please try again in a moment.")}
        action={{ label: t("Try again"), href: `/shops/${shop}` }}
      />
    );
  }

  if (products.length === 0) {
    const hasFilters = Object.keys(searchParams ?? {}).some(
      (key) => key !== "page"
    );
    const label = category ? electronicsCategoryLabel(category) : undefined;
    if (shop === ELECTRONICS_SLUG && label && !hasFilters) {
      return (
        <StateMessage
          className="mt-6"
          title={t("No verified {label} products yet", { label: t(label) })}
          description={t("We only list devices whose specifications we could confirm on the manufacturer's official website. This range will appear once verified products are added.")}
          action={{ label: t("Browse all mobiles & electronics"), href: `/shops/${ELECTRONICS_SLUG}` }}
        />
      );
    }
    return <NoProductFound resetHref={category ? `/shops/${shop}/${category}` : `/shops/${shop}`} />;
  }

  const settings = layoutSettings?.[shop] || { productCardVariants: "style-1" };

  return (
    <>
      <p
        className="pt-5 text-sm text-muted-foreground"
        aria-live="polite"
        data-testid="result-count"
      >
        {totalCount} {totalCount === 1 ? t("product") : t("products")}
        {searchTerm ? (
          <>
            {" "}{t("for")} <span className="font-semibold text-foreground">“{searchTerm}”</span>
          </>
        ) : null}
      </p>
      <div className="grid-layout pt-4">
        {products.map((product) => (
          <ProductCard
            product={product}
            variants={settings.productCardVariants}
            key={product._id}
          />
        ))}
      </div>
      <Paginations
        totalCount={totalCount}
        currentPage={currentPage}
        totalPages={totalPages}
      />
    </>
  );
};

export default ProductGrid;
