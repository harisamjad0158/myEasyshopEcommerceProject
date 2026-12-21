"use client";

import { STOREFRONT_SHOPS, shopLabel } from "@/lib/storefront";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useEffect, useState } from "react";
import StoreProductCard from "./cards/StoreProductCard";
import { ProductCardSkeleton } from "./loader/ProductLoader";
import StateMessage from "./StateMessage";

type FeaturedParams = {
  featured?: string;
};

const DEFAULT_SHOP = "gadgets";

const FeaturedProducts = ({ featured }: FeaturedParams) => {
  const activeShop =
    featured && STOREFRONT_SHOPS.some((s) => s.slug === featured)
      ? featured
      : featured || DEFAULT_SHOP;
  const [products, setProducts] = useState<AllProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setFailed(false);
        const res = await fetch(
          `/api/products/featured?category=${encodeURIComponent(activeShop)}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setProducts(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Error fetching products:", error);
        if (!cancelled) {
          setFailed(true);
          setProducts([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProducts();
    return () => {
      cancelled = true;
    };
  }, [activeShop]);

  return (
    <section
      id="featured"
      className="featured-products scroll-mt-40 bg-secondary"
      aria-labelledby="featured-title"
    >
      <div className="es-container es-section">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="es-eyebrow">Featured</p>
            <h2 id="featured-title" className="es-heading mt-1.5">
              Popular in {shopLabel(activeShop)}
            </h2>
          </div>
          <nav aria-label="Featured shop" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            <ul className="flex w-max gap-2">
              {STOREFRONT_SHOPS.map((shop) => {
                const active = shop.slug === activeShop;
                return (
                  <li key={shop.slug}>
                    <Link
                      href={`?featured=${shop.slug}#featured`}
                      scroll={false}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                        active
                          ? "border-ink bg-ink text-background"
                          : "border-border bg-background text-foreground hover:border-foreground/30"
                      )}
                    >
                      {shop.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        {loading ? (
          <div
            className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5 lg:gap-5"
            role="status"
            aria-label="Loading featured products"
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : failed ? (
          <StateMessage
            variant="error"
            title="Featured products couldn't be loaded"
            description="Please refresh the page or browse the shop directly."
            action={{ label: `Open ${shopLabel(activeShop)}`, href: `/shops/${activeShop}` }}
          />
        ) : products.length === 0 ? (
          <StateMessage
            title={`No featured products in ${shopLabel(activeShop)} yet`}
            action={{ label: "Browse all shops", href: "/shops" }}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5 lg:gap-5">
            {products.map((product) => (
              <StoreProductCard key={product._id} product={product} ctaStyle="style-1" />
            ))}
          </div>
        )}

        <div className="mt-8 flex justify-center">
          <Link
            href={`/shops/${activeShop}`}
            className="inline-flex h-11 items-center rounded-lg border border-input bg-background px-6 text-sm font-semibold transition-colors hover:border-foreground/40"
          >
            View all {shopLabel(activeShop)}
          </Link>
        </div>
      </div>
    </section>
  );
};

export default FeaturedProducts;
