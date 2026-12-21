"use client";

import { AnimatePresence, motion } from "framer-motion";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { HiMiniXMark } from "react-icons/hi2";
import { Button } from "../ui/button";

const SelectedFilters = () => {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const [selectedFilters, setSelectedFilters] = useState<[string, string][]>(
    []
  );

  useEffect(() => {
    const keyValues = Array.from(searchParams.entries());

    setSelectedFilters(keyValues);
  }, [searchParams]);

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
            <motion.li
              layout
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
            >
              <Button
                variant="outline"
                className="h-8 rounded-full px-3 text-sm font-medium"
                onClick={() => handleClear("clear all")}
              >
                Clear all
              </Button>
            </motion.li>

            {selectedFilters.map((f, i) => (
              <motion.li
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                key={i}
              >
                <Button
                  variant="outline"
                  className="h-8 gap-1.5 rounded-full px-3 text-sm font-medium"
                  onClick={() => handleClear(f[0])}
                  aria-label={`Remove filter ${f[0] === "q" ? "search" : f[0]}: ${f[1]}`}
                >
                  <span className="capitalize text-muted-foreground">{f[0] === "q" ? "Search" : f[0]}:</span>
                  <span>{f[1]}</span>
                  <HiMiniXMark aria-hidden="true" />
                </Button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
};

export default SelectedFilters;
