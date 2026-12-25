"use client";

import fetchData from "@/lib/fetchDataFromApi";
import { useT } from "@/lib/i18n/client";
import { formatPrice } from "@/lib/storefront";
import type { AllProduct } from "@/types/product";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const MIN_LENGTH = 2;
const DELAY_MS = 250;
const LIMIT = 6;

type SearchSuggestionsProps = { term: string; shop?: string; onSelect: () => void };

/** Matching products below the search field while the customer types. */
const SearchSuggestions = ({ term, shop, onSelect }: SearchSuggestionsProps) => {
  const t = useT();
  const query = term.trim();
  const [found, setFound] = useState<{ query: string; products: AllProduct[] }>({ query: "", products: [] });

  useEffect(() => {
    if (query.length < MIN_LENGTH) return;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const { data } = await fetchData.get("/products", {
          search: query,
          limit: LIMIT,
          ...(shop ? { shop_category: shop } : {}),
        });
        if (current) setFound({ query, products: data?.products ?? [] });
      } catch {
        // Suggestions are optional; the search itself still works.
        if (current) setFound({ query, products: [] });
      }
    }, DELAY_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [query, shop]);

  if (query.length < MIN_LENGTH || found.products.length === 0) return null;

  return (
    <ul
      aria-label={t("Product suggestions")}
      className="absolute inset-x-0 top-full z-50 mt-1.5 max-h-[60vh] overflow-y-auto rounded-xl border border-border bg-background p-1.5 shadow-card-hover"
      data-testid="search-suggestions"
    >
      {found.products.map((product) => (
        <li key={product._id}>
          <Link
            href={`/products/${product._id}`}
            // Keeps focus in the field, so the list is still there on click.
            onMouseDown={(event) => event.preventDefault()}
            onClick={onSelect}
            className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-secondary focus-visible:bg-secondary"
          >
            {product.image?.[0] && (
              <Image src={product.image[0]} alt="" width={40} height={40} className="es-product-img h-10 w-10 shrink-0 object-contain" />
            )}
            <span className="min-w-0 flex-1 truncate">{t(product.title)}</span>
            <span className="shrink-0 font-semibold">{formatPrice(product.price)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
};

export default SearchSuggestions;
