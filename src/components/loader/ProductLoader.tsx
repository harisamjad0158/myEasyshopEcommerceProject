"use client";

import { useT } from "@/lib/i18n/client";
import Skeleton from "./Skeleton";

/** Skeleton grid that mirrors StoreProductCard dimensions to avoid layout shift. */
export const ProductCardSkeleton = () => (
  <div className="overflow-hidden rounded-xl border border-border bg-card">
    <Skeleton className="aspect-square w-full" />
    <div className="space-y-2.5 p-3 sm:p-4">
      <Skeleton className="h-3 w-16 rounded-full" />
      <Skeleton className="h-4 w-4/5 rounded-full" />
      <Skeleton className="h-4 w-1/3 rounded-full" />
      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  </div>
);

const ProductLoader = ({ count = 8 }: { count?: number }) => {
  const t = useT();
  return (
    <div className="grid-layout pt-6" role="status" aria-label={t("Loading products")}>
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
};

export default ProductLoader;
