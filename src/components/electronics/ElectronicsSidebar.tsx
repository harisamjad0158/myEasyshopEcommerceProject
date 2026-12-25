"use client";

import { useT } from "@/lib/i18n/client";
import { ELECTRONICS_GROUPS, GADGETS_MENU, electronicsHref } from "@/lib/electronics";
import { cn } from "@/lib/utils";
import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import ElectronicsFilters from "./ElectronicsFilters";

const CategoryTree = () => {
  const t = useT();
  const pathname = usePathname();
  const isActive = (slug?: string) => pathname === electronicsHref(slug);

  return (
    <nav aria-label={t("Mobiles and electronics categories")}>
      <Link
        href={electronicsHref()}
        aria-current={isActive() ? "page" : undefined}
        className={cn(
          "block rounded-md px-2 py-1.5 text-sm font-semibold hover:bg-secondary",
          isActive() && "bg-secondary"
        )}
      >
        {t("All mobiles & electronics")}
      </Link>
      <ul className="mt-1 space-y-3">
        {ELECTRONICS_GROUPS.map((group) => (
          <li key={group.slug}>
            <Link
              href={electronicsHref(group.slug)}
              aria-current={isActive(group.slug) ? "page" : undefined}
              className={cn(
                "block rounded-md px-2 py-1.5 text-sm font-semibold hover:bg-secondary",
                isActive(group.slug) && "bg-secondary"
              )}
            >
              {t(group.label)}
            </Link>
            <ul className="ml-2 border-l border-border pl-2">
              {group.subcategories.map((sub) => (
                <li key={sub.slug}>
                  <Link
                    href={electronicsHref(sub.slug)}
                    aria-current={isActive(sub.slug) ? "page" : undefined}
                    className={cn(
                      "block rounded-md px-2 py-1 text-sm text-foreground/75 hover:bg-secondary hover:text-foreground",
                      isActive(sub.slug) && "bg-secondary font-medium text-foreground"
                    )}
                  >
                    {t(sub.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
        <li>
          <Link
            href={GADGETS_MENU.href}
            className="block rounded-md px-2 py-1.5 text-sm font-semibold hover:bg-secondary"
          >
            {t(GADGETS_MENU.label)}
          </Link>
          <ul className="ml-2 border-l border-border pl-2">
            {GADGETS_MENU.items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="block rounded-md px-2 py-1 text-sm text-foreground/75 hover:bg-secondary hover:text-foreground"
                >
                  {t(item.label)}
                </Link>
              </li>
            ))}
          </ul>
        </li>
      </ul>
    </nav>
  );
};

const FiltersFallback = () => (
  <div className="h-40 animate-pulse rounded-lg bg-secondary" aria-hidden="true" />
);

/** Desktop sidebar: category tree + filters. */
export const ElectronicsSidebar = () => {
  const t = useT();
  return (
  <aside className="hidden w-64 shrink-0 space-y-6 lg:block" aria-label={t("Browse and filter")}>
    <CategoryTree />
    <div className="border-t border-border pt-5">
      <h2 className="mb-3 text-base font-semibold">{t("Filters")}</h2>
      <Suspense fallback={<FiltersFallback />}>
        <ElectronicsFilters idPrefix="desk" />
      </Suspense>
    </div>
  </aside>
);
};

/** Below the lg breakpoint: a disclosure with the same categories and filters. */
export const ElectronicsMobileFilters = () => {
  const t = useT();
  return (
  <details className="group mt-4 rounded-xl border border-border lg:hidden" data-testid="electronics-mobile-filters">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
      <span className="flex items-center gap-2">
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        {t("Categories & filters")}
      </span>
      <span className="text-xs font-normal text-muted-foreground group-open:hidden">{t("Show")}</span>
      <span className="hidden text-xs font-normal text-muted-foreground group-open:inline">{t("Hide")}</span>
    </summary>
    <div className="space-y-6 border-t border-border px-4 py-4">
      <Suspense fallback={<FiltersFallback />}>
        <ElectronicsFilters idPrefix="mob" />
      </Suspense>
      <div className="border-t border-border pt-4">
        <CategoryTree />
      </div>
    </div>
  </details>
);
};
