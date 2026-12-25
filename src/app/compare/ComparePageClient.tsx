"use client";

import { useT } from "@/lib/i18n/client";
import StateMessage from "@/components/StateMessage";
import { clearCompare, removeFromCompare } from "@/lib/features/compare/compareSlice";
import fetchData from "@/lib/fetchDataFromApi";
import { useAppSelector } from "@/lib/hooks";
import { formatPrice } from "@/lib/storefront";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";

type Row = {
  label: string;
  value: (p: ElectronicsProduct) => string | undefined;
};

const NOT_STATED = "Not stated";

const formatGb = (gb: number) => (gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`);

/** Every value comes from the product document; missing values show "Not stated". */
export const COMPARE_ROWS: Row[] = [
  { label: "Brand", value: (p) => p.brand },
  { label: "Model", value: (p) => p.model },
  { label: "Demo price", value: (p) => (typeof p.price === "number" ? formatPrice(p.price) : undefined) },
  { label: "Storage", value: (p) => (p.storageGb?.length ? p.storageGb.map(formatGb).join(", ") : undefined) },
  { label: "RAM", value: (p) => p.specs?.ram },
  { label: "Display", value: (p) => p.specs?.display },
  { label: "Screen size", value: (p) => (p.screenInches ? `${p.screenInches}"` : undefined) },
  { label: "Processor", value: (p) => p.specs?.processor },
  { label: "Camera", value: (p) => p.specs?.camera },
  { label: "Battery", value: (p) => p.specs?.battery },
  { label: "Operating system", value: (p) => p.specs?.os },
  { label: "Connectivity", value: (p) => p.specs?.connectivity },
  { label: "Compatible with", value: (p) => p.specs?.compatibility },
  { label: "Colours", value: (p) => (p.colors?.length ? p.colors.join(", ") : undefined) },
  { label: "Availability (demo)", value: (p) => (typeof p.amount === "number" ? (p.amount > 0 ? "In stock" : "Out of stock") : undefined) },
];

type LoadResult =
  | { key: string; status: "error" }
  | { key: string; status: "ready"; products: ElectronicsProduct[]; missing: string[] };

const ComparePageClient = () => {
  const t = useT();
  const isClient = useIsClient();
  const dispatch = useDispatch();
  const items = useAppSelector((state) => state.compareSlice.items);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const key = items.map((i) => i._id).join(",");

  useEffect(() => {
    if (!isClient || !key) return;
    const ids = key.split(",");
    let active = true;
    Promise.allSettled(ids.map((id) => fetchData.get(`/singleProduct/${encodeURIComponent(id)}`)))
      .then((results) => {
        if (!active) return;
        const products: ElectronicsProduct[] = [];
        const missing: string[] = [];
        results.forEach((outcome, index) => {
          if (outcome.status === "fulfilled") products.push(outcome.value.data as ElectronicsProduct);
          else missing.push(ids[index]);
        });
        setResult(
          products.length === 0 && missing.length > 0
            ? { key, status: "error" }
            : { key, status: "ready", products, missing }
        );
      });
    return () => {
      active = false;
    };
  }, [isClient, key]);

  // Derived: an empty list needs no request; a result for an older list is stale.
  const state = useMemo<{ status: "loading" } | LoadResult>(
    () =>
      !key
        ? { key, status: "ready", products: [], missing: [] }
        : result && result.key === key
          ? result
          : { status: "loading" },
    [key, result]
  );

  const rows = useMemo(() => {
    if (state.status !== "ready") return [];
    return COMPARE_ROWS.map((row) => {
      const values = state.products.map((p) => row.value(p) ?? NOT_STATED);
      const differs = new Set(values).size > 1;
      return { ...row, values, differs };
    }).filter((row) => row.values.some((v) => v !== NOT_STATED));
  }, [state]);

  if (!isClient || state.status === "loading") {
    return <div className="mt-8 h-64 animate-pulse rounded-xl bg-secondary" aria-busy="true" aria-label={t("Loading comparison")} />;
  }

  if (state.status === "error") {
    return (
      <StateMessage
        variant="error"
        className="mt-8"
        title={t("We couldn't load these products")}
        description={t("The product service didn't respond. Please try again in a moment.")}
        action={{ label: t("Try again"), href: "/compare" }}
      />
    );
  }

  if (state.products.length < 2) {
    return (
      <StateMessage
        className="mt-8"
        title={state.products.length === 1 ? t("Add one more product") : t("Nothing to compare yet")}
        description={t("Choose “Compare” on two to four similar products, for example phones or tablets.")}
        action={{ label: t("Browse mobiles & electronics"), href: "/shops/mobile-electronics" }}
      />
    );
  }

  const visibleRows = onlyDifferences ? rows.filter((r) => r.differs) : rows;

  return (
    <div className="mt-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[hsl(var(--primary))]"
            checked={onlyDifferences}
            onChange={(e) => setOnlyDifferences(e.target.checked)}
          />
          {t("Show only differences")}
        </label>
        <button
          type="button"
          className="text-sm font-medium underline underline-offset-4"
          onClick={() => dispatch(clearCompare())}
        >
          {t("Clear comparison")}
        </button>
      </div>

      {state.missing.length > 0 && (
        <p role="status" className="mb-4 text-sm text-red-700 dark:text-red-400">
          {state.missing.length} {t("saved product(s) are no longer available and were skipped.")}
        </p>
      )}

      <div className="overflow-x-auto rounded-xl border border-border" tabIndex={0} aria-label={t("Comparison table, scroll horizontally on small screens")}>
        <table className="w-full min-w-[640px] border-collapse text-sm" data-testid="compare-table">
          <caption className="sr-only">{t("Specification comparison. Rows that differ are highlighted.")}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-40 bg-secondary p-3 text-left align-bottom font-semibold">
                {t("Product")}
              </th>
              {state.products.map((p) => (
                <th key={p._id} scope="col" className="p-3 text-left align-top font-normal">
                  <div className="flex flex-col gap-2">
                    <span className="es-image-well relative block aspect-square w-28 overflow-hidden rounded-lg">
                      {p.image?.[0] && <Image src={p.image[0]} alt="" fill sizes="112px" className="object-contain p-1" />}
                    </span>
                    <Link href={`/products/${p._id}`} className="font-semibold hover:underline">
                      {t(p.title)}
                    </Link>
                    <button
                      type="button"
                      className="flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => dispatch(removeFromCompare(p._id))}
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                      {t("Remove")}<span className="sr-only"> {t(p.title)}</span>
                    </button>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => (
              <tr key={row.label} className={cn("border-t border-border", row.differs && "bg-brand-soft/60")}>
                <th scope="row" className="bg-secondary p-3 text-left align-top font-medium">
                  {t(row.label)}
                  {row.differs && <span className="sr-only"> {t("(differs)")}</span>}
                </th>
                {row.values.map((value, index) => (
                  <td
                    key={state.products[index]._id}
                    className={cn("p-3 align-top", value === NOT_STATED && "text-muted-foreground")}
                  >
                    {value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        {t("Specifications as published on the manufacturers' official pages (see each product page for sources). Prices and availability are demonstration values.")}
      </p>
    </div>
  );
};

export default ComparePageClient;
