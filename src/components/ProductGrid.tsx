import { buildProductQuery } from "@/lib/validation/product-query";
import fetchData from "@/lib/fetchDataFromApi";
import layoutSettings from "@/lib/layoutSettings";
import NoProductFound from "./NoProductFound";
import Paginations from "./Paginations";
import ProductCard from "./cards/ProductCard";
import StateMessage from "./StateMessage";
import type { AllProduct } from "@/types/product";

type CategoryPageProps = {
  searchParams: SearchParamsType;
  params: {
    category: string;
    shop: string;
  };
};

const ProductGrid = async ({ params, searchParams }: CategoryPageProps) => {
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
        title="We couldn't load products"
        description="The product service didn't respond. Please try again in a moment."
        action={{ label: "Try again", href: `/shops/${shop}` }}
      />
    );
  }

  if (products.length === 0) {
    return <NoProductFound resetHref={`/shops/${shop}`} />;
  }

  const settings = layoutSettings?.[shop] || { productCardVariants: "style-1" };

  return (
    <>
      <p
        className="pt-5 text-sm text-muted-foreground"
        aria-live="polite"
        data-testid="result-count"
      >
        {totalCount} {totalCount === 1 ? "product" : "products"}
        {searchTerm ? (
          <>
            {" "}for <span className="font-semibold text-foreground">“{searchTerm}”</span>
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
