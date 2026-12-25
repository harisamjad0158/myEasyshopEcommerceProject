"use client";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";

/**
 * Route-level loading indicator: a calm spinner with an accessible label.
 * Callers pass min-h-screen so the footer stays below the fold while a route
 * streams in (otherwise it jumps when the page arrives: layout shift).
 */
const LoaderDots = ({ className }: { className?: string }) => {
  const t = useT();
  return (
    <div
      className={cn("flex min-h-[50vh] items-center justify-center", className)}
      role="status"
      aria-live="polite"
    >
      <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-border border-t-primary" />
      <span className="sr-only">{t("Loading…")}</span>
    </div>
  );
};

export default LoaderDots;
