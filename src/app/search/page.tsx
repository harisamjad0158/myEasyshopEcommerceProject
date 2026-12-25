import { getT } from "@/lib/i18n/server";
import ProductCard from "@/components/cards/ProductCard";
import NoProductFound from "@/components/NoProductFound";
import Paginations from "@/components/Paginations";
import StateMessage from "@/components/StateMessage";
import fetchData from "@/lib/fetchDataFromApi";
import type { Metadata } from "next";

type SearchPageProps = {
  searchParams: Promise<SearchParamsType>;
};

export const metadata: Metadata = {
  title: "Search | EasyShop",
  robots: { index: false },
};

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/** Search across every shop, including Mobiles & Electronics. */
const SearchPage = async ({ searchParams }: SearchPageProps) => {
  const t = await getT();
  const params = await searchParams;
  const term = (first(params.q) ?? "").trim().slice(0, 200);
  const page = Math.max(1, Number(first(params.page)) || 1);

  type SearchResult =
    | { status: "idle" }
    | { status: "error" }
    | {
        status: "ok";
        products: AllProduct[];
        pagination: { total: number; page: number; pages: number };
      };

  let result: SearchResult = { status: "idle" };
  if (term) {
    try {
      const res = await fetchData.get("/products", {
        search: term,
        page,
        limit: 20,
        sort: "title:asc",
      });
      result = {
        status: "ok",
        products: (res.data?.products ?? []) as AllProduct[],
        pagination: res.data?.pagination ?? { total: 0, page, pages: 0 },
      };
    } catch {
      result = { status: "error" };
    }
  }

  let body: React.ReactNode;
  if (result.status === "idle") {
    body = (
      <StateMessage
        className="mt-6"
        title={t("Search all shops")}
        description={t("Type a product, brand or model in the search bar, for example “Galaxy”, “iPad” or “bread”.")}
      />
    );
  } else if (result.status === "error") {
    body = (
      <StateMessage
        variant="error"
        className="mt-6"
        title={t("Search is unavailable")}
        description={t("The product service didn't respond. Please try again in a moment.")}
        action={{ label: t("Try again"), href: `/search?q=${encodeURIComponent(term)}` }}
      />
    );
  } else if (result.products.length === 0) {
    body = <NoProductFound resetHref="/shops" />;
  } else {
    const { products, pagination } = result;
    body = (
      <>
        <p className="pt-5 text-sm text-muted-foreground" aria-live="polite" data-testid="result-count">
          {pagination.total} {pagination.total === 1 ? t("product") : t("products")} {t("for")}{" "}
          <span className="font-semibold text-foreground">“{term}”</span>
        </p>
        <div className="grid-layout pt-4">
          {products.map((product) => (
            <ProductCard product={product} key={product._id} variants="style-1" />
          ))}
        </div>
        <Paginations
          totalCount={pagination.total}
          currentPage={pagination.page}
          totalPages={pagination.pages}
        />
      </>
    );
  }

  return (
    <div className="pb-16">
      <div className="border-b border-border bg-secondary">
        <div className="es-container py-7 md:py-9">
          <p className="es-eyebrow">{t("Search")}</p>
          <h1 className="mt-2 text-3xl font-semibold md:text-4xl">
            {term ? <>{t("Results for “")}{term}”</> : t("Search all shops")}
          </h1>
        </div>
      </div>
      <section className="es-container">{body}</section>
    </div>
  );
};

export default SearchPage;
