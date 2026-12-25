"use client";

import { useT } from "@/lib/i18n/client";
import { AnimatePresence, m } from "framer-motion";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { HiMiniXMark } from "react-icons/hi2";
import { Button } from "../ui/button";

const SelectedFilters = () => {
  const t = useT();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  // Active filters are derived from the URL; "page" is navigation, not a filter.
  const selectedFilters = Array.from(searchParams.entries()).filter(
    ([key]) => key !== "page"
  );

  const handleClear = (key: string) => {
    const params = new URLSearchParams(searchParams.toString());

    if (key === "clear all") {
      router.push(`${pathname}`);
    } else {
      params.delete(key);
      router.push(`${pathname}/?${params.toString()}`);
    }
  };

  return (
    <div className="w-full">
      {selectedFilters.length > 0 && (
        <ul className="narrowScrollbar flex gap-2 items-center mt-4 pb-1 sm:hidden overflow-auto w-full">
          <AnimatePresence>
            <m.li
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
            >
              <Button
                variant="outline"
                className="h-8 rounded-full px-3 text-sm font-medium"
                onClick={() => handleClear("clear all")}
              >
                {t("Clear all")}
              </Button>
            </m.li>

            {selectedFilters.map((f, i) => (
              <m.li
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                key={i}
              >
                <Button
                  variant="outline"
                  className="h-8 gap-1.5 rounded-full px-3 text-sm font-medium"
                  onClick={() => handleClear(f[0])}
                  aria-label={t("Remove filter {v}: {v1}", { v: f[0] === "q" ? t("Search") : f[0], v1: f[1] })}
                >
                  <span className="capitalize text-muted-foreground">{f[0] === "q" ? t("Search") : f[0]}:</span>
                  <span>{f[1]}</span>
                  <HiMiniXMark aria-hidden="true" />
                </Button>
              </m.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
};

export default SelectedFilters;
