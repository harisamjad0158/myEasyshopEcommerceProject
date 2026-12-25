"use client";

import { useT } from "@/lib/i18n/client";
import {
  clearCompare,
  dismissCompareNotice,
  removeFromCompare,
} from "@/lib/features/compare/compareSlice";
import { COMPARE_LIMIT } from "@/lib/electronics";
import { useAppSelector } from "@/lib/hooks";
import { useIsClient } from "@/lib/use-is-client";
import { GitCompareArrows, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDispatch } from "react-redux";

/** Sticky compare tray; sits above the mobile bottom menu. Hidden on /compare. */
const CompareBar = () => {
  const t = useT();
  const isClient = useIsClient();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const { items, notice } = useAppSelector((state) => state.compareSlice);

  if (!isClient || pathname === "/compare" || (items.length === 0 && !notice)) {
    return null;
  }

  return (
    <section
      aria-label={t("Product comparison")}
      className="fixed inset-x-0 bottom-16 z-30 border-t border-border bg-background/95 shadow-card-hover backdrop-blur md:bottom-0"
      data-testid="compare-bar"
    >
      <div className="es-container flex flex-wrap items-center gap-3 py-2.5">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
          {t("Compare")} {items.length}/{COMPARE_LIMIT}
        </p>
        <ul className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          {items.map((item) => (
            <li key={item._id} className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border py-1 pl-1 pr-1.5">
              {item.image && (
                <span className="es-image-well relative h-8 w-8 overflow-hidden rounded-md">
                  <Image src={item.image} alt="" fill sizes="32px" className="object-contain" />
                </span>
              )}
              <span className="max-w-[9rem] truncate text-xs">{t(item.title)}</span>
              <button
                type="button"
                className="flex h-6 w-6 items-center justify-center rounded hover:bg-secondary"
                aria-label={t("Remove {title} from comparison", { title: t(item.title) })}
                onClick={() => dispatch(removeFromCompare(item._id))}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {notice && (
          <p role="status" className="flex items-center gap-1 text-xs text-red-700 dark:text-red-400">
            {notice}
            <button
              type="button"
              className="ml-1 underline"
              onClick={() => dispatch(dismissCompareNotice())}
            >
              {t("Dismiss")}
            </button>
          </p>
        )}
        <div className="flex items-center gap-2">
          {items.length > 0 && (
            <button
              type="button"
              className="h-9 rounded-lg px-3 text-sm font-medium hover:bg-secondary"
              onClick={() => dispatch(clearCompare())}
            >
              {t("Clear")}
            </button>
          )}
          {items.length >= 2 ? (
            <Link
              href="/compare"
              className="flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-[#F0B800]"
              data-testid="compare-open"
            >
              {t("Compare now")}
            </Link>
          ) : (
            items.length === 1 && (
              <span className="text-xs text-muted-foreground">{t("Add one more product to compare")}</span>
            )
          )}
        </div>
      </div>
    </section>
  );
};

export default CompareBar;
