import { getT } from "@/lib/i18n/server";
import ProductGrid from "@/components/ProductGrid";
import SelectedFilters from "@/components/filters/SelectedFilters";
import ProductLoader from "@/components/loader/ProductLoader";
import {
  ELECTRONICS_SLUG,
  electronicsCategoryLabel,
} from "@/lib/electronics";
import { notFound } from "next/navigation";
import { Suspense } from "react";

type CategoryPageProps = {
  searchParams: Promise<SearchParamsType>;
  params: Promise<{ shop: string; category: string }>;
};

const CategoryPage = async ({ params, searchParams }: CategoryPageProps) => {
  const t = await getT();
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const isElectronics = resolvedParams.shop === ELECTRONICS_SLUG;
  const electronicsLabel = isElectronics
    ? electronicsCategoryLabel(resolvedParams.category)
    : undefined;

  // Electronics categories come from a fixed taxonomy: unknown slugs are 404s.
  if (isElectronics && !electronicsLabel) {
    notFound();
  }

  return (
    <section className="category-page">
      {electronicsLabel && (
        <h2 className="pt-5 text-xl font-semibold" data-testid="category-heading">
          {t(electronicsLabel)}
        </h2>
      )}
      <SelectedFilters />
      <Suspense fallback={<ProductLoader />}>
        <ProductGrid searchParams={resolvedSearchParams} params={resolvedParams} />
      </Suspense>
    </section>
  );
};

export default CategoryPage;
