"use client";

import { useT } from "@/lib/i18n/client";
import fetchData from "@/lib/fetchDataFromApi";
import { ELECTRONICS_SLUG, isElectronicsCategory } from "@/lib/electronics";
import { cn } from "@/lib/utils";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useMemo, useOptimistic, useState, useTransition } from "react";
import { Button } from "../ui/button";

type Bucket = { value: string | number; count: number };
export type Facets = {
  brands: Bucket[];
  storage: Bucket[];
  ram: Bucket[];
  os: Bucket[];
  connectivity: Bucket[];
  colors: Bucket[];
  total: number;
  inStock: number;
  price: { min: number | null; max: number | null };
  screen: { min: number | null; max: number | null };
};

const SCREEN_RANGES = [
  { id: "s1", label: "Up to 6.3\"", min: 0, max: 6.3 },
  { id: "s2", label: "6.3\" – 6.9\"", min: 6.3, max: 6.9 },
  { id: "s3", label: "6.9\" – 8\"", min: 6.9, max: 8 },
  { id: "s4", label: "8\" – 11.5\"", min: 8, max: 11.5 },
  { id: "s5", label: "Over 11.5\"", min: 11.5, max: 100 },
];

const formatGb = (gb: number) => (gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`);
const MAX_COLORS = 24;

type ElectronicsFiltersProps = { idPrefix: string; className?: string };

/**
 * Facet-driven filters for the Mobiles & Electronics shop. Every option is a
 * value that exists in the current category; selections are URL parameters,
 * so results are shareable and work with back/forward navigation.
 */
const ElectronicsFilters = ({ idPrefix, className }: ElectronicsFiltersProps) => {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // The URL is the source of truth; the optimistic copy shows a selection the
  // moment it is made and lets quick successive clicks build on each other.
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useOptimistic(searchParams.toString());
  const current = useMemo(() => new URLSearchParams(query), [query]);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [failed, setFailed] = useState(false);

  const category = useMemo(() => {
    const parts = pathname.split("/").filter(Boolean);
    const candidate = parts[0] === "shops" && parts[1] === ELECTRONICS_SLUG ? parts[2] : undefined;
    return candidate && isElectronicsCategory(candidate) ? candidate : undefined;
  }, [pathname]);

  useEffect(() => {
    let active = true;
    fetchData
      .get("/products/facets", {
        shop_category: ELECTRONICS_SLUG,
        ...(category ? { categories: category } : {}),
      })
      .then((res) => {
        if (!active) return;
        setFacets(res.data as Facets);
        setFailed(false);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [category]);

  const selected = (name: string) =>
    (current.get(name) ?? "").split(",").filter(Boolean);

  const push = (params: URLSearchParams) => {
    params.set("page", "1");
    const next = params.toString();
    startTransition(() => {
      setQuery(next);
      router.push(`${pathname}?${next}`, { scroll: false });
    });
  };

  const toggle = (name: string, value: string) => {
    const params = new URLSearchParams(query);
    const chosen = selected(name);
    const next = chosen.includes(value)
      ? chosen.filter((v) => v !== value)
      : [...chosen, value];
    if (next.length) params.set(name, next.join(","));
    else params.delete(name);
    push(params);
  };

  const setScreen = (min?: number, max?: number) => {
    const params = new URLSearchParams(query);
    if (min === undefined) {
      params.delete("screenMin");
      params.delete("screenMax");
    } else {
      params.set("screenMin", String(min));
      params.set("screenMax", String(max));
    }
    push(params);
  };

  const applyPrice = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams(query);
    for (const key of ["minPrice", "maxPrice"] as const) {
      const value = String(data.get(key) ?? "").trim();
      if (value && Number(value) >= 0) params.set(key, value);
      else params.delete(key);
    }
    push(params);
  };

  if (failed) {
    return (
      <p role="status" className={cn("text-sm text-muted-foreground", className)}>
        {t("Filters are unavailable right now. Products can still be browsed and sorted.")}
      </p>
    );
  }

  if (!facets) {
    return (
      <div className={cn("space-y-3", className)} aria-busy="true" aria-label={t("Loading filters")}>
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-secondary" />
        ))}
      </div>
    );
  }

  const groups: { name: string; legend: string; buckets: Bucket[]; label?: (v: Bucket["value"]) => string }[] = [
    { name: "brand", legend: "Brand", buckets: facets.brands },
    { name: "storage", legend: "Storage", buckets: facets.storage, label: (v) => formatGb(Number(v)) },
    { name: "ram", legend: "RAM", buckets: facets.ram, label: (v) => `${v} GB` },
    { name: "os", legend: "Operating system", buckets: facets.os },
    { name: "connectivity", legend: "Connectivity", buckets: facets.connectivity },
    { name: "color", legend: "Colour", buckets: facets.colors.slice().sort((a, b) => b.count - a.count).slice(0, MAX_COLORS) },
  ];

  const screenMin = current.get("screenMin");
  const screenMax = current.get("screenMax");
  const inStockOnly = current.get("availability") === "in_stock";

  return (
    <div
      className={cn("space-y-5 text-sm", className)}
      data-testid="electronics-filters"
      data-pending={pending || undefined}
    >
      <fieldset>
        <legend className="mb-2 font-semibold">{t("Availability")}</legend>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[hsl(var(--primary))]"
            checked={inStockOnly}
            onChange={() => {
              const params = new URLSearchParams(query);
              if (inStockOnly) params.delete("availability");
              else params.set("availability", "in_stock");
              push(params);
            }}
          />
          {t("In stock only")} <span className="text-muted-foreground">({facets.inStock})</span>
        </label>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-semibold">{t("Price")}</legend>
        <form onSubmit={applyPrice} className="flex items-end gap-2" key={`${current.get("minPrice")}-${current.get("maxPrice")}`}>
          <label className="flex-1">
            <span className="mb-1 block text-xs text-muted-foreground">{t("Min ($)")}</span>
            <input
              name="minPrice"
              type="number"
              min={0}
              inputMode="decimal"
              defaultValue={current.get("minPrice") ?? ""}
              placeholder={facets.price.min !== null ? String(Math.floor(facets.price.min)) : "0"}
              className="h-9 w-full rounded-md border border-input bg-background px-2"
            />
          </label>
          <label className="flex-1">
            <span className="mb-1 block text-xs text-muted-foreground">{t("Max ($)")}</span>
            <input
              name="maxPrice"
              type="number"
              min={0}
              inputMode="decimal"
              defaultValue={current.get("maxPrice") ?? ""}
              placeholder={facets.price.max !== null ? String(Math.ceil(facets.price.max)) : ""}
              className="h-9 w-full rounded-md border border-input bg-background px-2"
            />
          </label>
          <Button type="submit" size="sm" variant="outline">
            {t("Apply")}
          </Button>
        </form>
      </fieldset>

      {facets.screen.min !== null && (
        <fieldset>
          <legend className="mb-2 font-semibold">{t("Screen size")}</legend>
          <ul className="space-y-1.5">
            <li>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name={`${idPrefix}-screen`}
                  className="h-4 w-4 accent-[hsl(var(--primary))]"
                  checked={!screenMin && !screenMax}
                  onChange={() => setScreen()}
                />
                {t("Any size")}
              </label>
            </li>
            {SCREEN_RANGES.map((range) => (
              <li key={range.id}>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name={`${idPrefix}-screen`}
                    className="h-4 w-4 accent-[hsl(var(--primary))]"
                    checked={screenMin === String(range.min) && screenMax === String(range.max)}
                    onChange={() => setScreen(range.min, range.max)}
                  />
                  {t(range.label)}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      {groups
        .filter((group) => group.buckets.length > 0)
        .map((group) => {
          const active = selected(group.name);
          return (
            <fieldset key={group.name}>
              <legend className="mb-2 font-semibold">{group.legend}</legend>
              <ul className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {group.buckets.map((bucket) => {
                  const value = String(bucket.value);
                  const id = `${idPrefix}-${group.name}-${value.replace(/[^a-z0-9]+/gi, "-")}`;
                  return (
                    <li key={value}>
                      <label htmlFor={id} className="flex cursor-pointer items-center gap-2">
                        <input
                          id={id}
                          type="checkbox"
                          className="h-4 w-4 accent-[hsl(var(--primary))]"
                          checked={active.includes(value)}
                          onChange={() => toggle(group.name, value)}
                        />
                        <span className="flex-1">{group.label ? group.label(bucket.value) : value}</span>
                        <span className="text-xs text-muted-foreground">{bucket.count}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          );
        })}
    </div>
  );
};

export default ElectronicsFilters;
