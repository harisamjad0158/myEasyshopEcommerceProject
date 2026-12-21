import FeaturedProducts from "@/components/FeaturedProducts";
import CategoryGrid from "@/components/home/CategoryGrid";
import HomeHero from "@/components/home/HomeHero";
import ProductRail, { ProductRailSkeleton } from "@/components/home/ProductRail";
import PromoBand from "@/components/home/PromoBand";
import { Suspense } from "react";

const newArrivals = {
  id: "new-arrivals",
  eyebrow: "Just added",
  title: "New arrivals",
  viewAllHref: "/shops",
  limit: 8,
};

const books = {
  id: "books",
  eyebrow: "Books",
  title: "From the reading shelf",
  viewAllHref: "/shops/books",
  limit: 4,
  ratio: "portrait" as const,
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParamsType>;
}) {
  const query = await searchParams;
  const featured = Array.isArray(query.featured)
    ? query.featured[0]
    : query.featured;

  return (
    <>
      <HomeHero />
      <CategoryGrid />
      <FeaturedProducts featured={featured ?? ""} />
      <Suspense fallback={<ProductRailSkeleton {...newArrivals} />}>
        <ProductRail {...newArrivals} query={{ sort: "createdAt:desc" }} />
      </Suspense>
      <PromoBand />
      <Suspense fallback={<ProductRailSkeleton {...books} />}>
        <ProductRail {...books} query={{ shop_category: "books", sort: "title:asc" }} />
      </Suspense>
    </>
  );
}
