"use client";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import SearchSuggestions from "./SearchSuggestions";
import shops from "@/data/shops.json";
import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, {
  Dispatch,
  SetStateAction,
  Suspense,
  useId,
  useState,
} from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "./ui/select";

type SearchBarProps = {
  setIsSearchOpen?: Dispatch<SetStateAction<boolean>>;
  className?: string;
  useSelect?: boolean;
};

/** Select value that searches every shop (results page: /search). */
const ALL_SHOPS = "all";

const shopName = (shop: { title: string; label?: string }) => shop.label ?? shop.title;

const shopFromPath = (pathname: string) => {
  const match = pathname.match(/^\/shops\/([^/?#]+)/);
  if (!match) return undefined;
  return shops.some((s) => s.title === match[1]) ? match[1] : undefined;
};

const SearchBarForm = ({
  setIsSearchOpen,
  className,
  useSelect,
}: SearchBarProps) => {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hintId = useId();
  const [searchValue, setSearchValue] = useState(
    searchParams.get("q")?.toString() ?? ""
  );
  const [selectedShop, setSelectedShop] = useState<string>(
    shopFromPath(pathname) ?? ALL_SHOPS
  );
  const [hint, setHint] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const closeSuggestions = () => setShowSuggestions(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const term = searchValue.trim();
    if (!term) {
      setHint("Type a product name to search.");
      return;
    }
    setHint("");
    router.push(
      selectedShop === ALL_SHOPS
        ? `/search?q=${encodeURIComponent(term)}`
        : `/shops/${selectedShop}?q=${encodeURIComponent(term)}`
    );
    closeSuggestions();
    setIsSearchOpen?.(false);
  };

  return (
    <div
      className={cn("relative w-full", className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) closeSuggestions();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") closeSuggestions();
      }}
    >
      <form
        role="search"
        aria-label={t("Product search")}
        className="searchBar flex h-11 w-full items-center overflow-hidden rounded-lg border border-input bg-secondary transition-colors focus-within:border-ring focus-within:bg-background"
        onSubmit={handleSubmit}
      >
        {useSelect && (
          <Select
            onValueChange={(v) => {
              setSelectedShop(v);
              setHint("");
            }}
            value={selectedShop}
          >
            <SelectTrigger
              aria-label={t("Search category")}
              className="h-full w-auto min-w-[112px] max-w-[150px] gap-1 rounded-none border-0 border-r border-input bg-transparent px-3 text-sm font-medium capitalize focus:ring-0"
            >
              <SelectValue placeholder={t("Category")} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel className="text-muted-foreground">
                  {t("Search in")}
                </SelectLabel>
                <SelectItem value={ALL_SHOPS}>{t("All shops")}</SelectItem>
                {shops.map((shop) => (
                  <SelectItem
                    value={shop.title}
                    key={shop.title}
                    className="capitalize"
                  >
                    {t(shopName(shop))}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}

        <label htmlFor={`${hintId}-q`} className="sr-only">
          {t("Search products")}
        </label>
        <input
          id={`${hintId}-q`}
          name="q"
          placeholder={t("Search for products…")}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          type="search"
          autoComplete="off"
          value={searchValue}
          aria-describedby={hint ? hintId : undefined}
          onChange={(e) => {
            setSearchValue(e.target.value);
            setShowSuggestions(true);
            if (hint) setHint("");
          }}
        />

        <button
          type="submit"
          aria-label={t("Search")}
          className="mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground transition-colors hover:bg-[#F0B800]"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
      {showSuggestions && (
        <SearchSuggestions
          term={searchValue}
          shop={selectedShop === ALL_SHOPS ? undefined : selectedShop}
          onSelect={() => {
            closeSuggestions();
            setIsSearchOpen?.(false);
          }}
        />
      )}
      {hint && (
        <p
          id={hintId}
          role="status"
          className="absolute left-0 top-full z-10 mt-1.5 rounded-md bg-ink px-2.5 py-1 text-xs font-medium text-background shadow-card"
        >
          {t(hint)}
        </p>
      )}
    </div>
  );
};

const SearchBar = ({
  setIsSearchOpen,
  className,
  useSelect = true,
}: SearchBarProps) => {
  // Remount on navigation so the category follows the shop being browsed.
  const pathname = usePathname();
  return (
    <Suspense
      fallback={
        <div className={cn("h-11 w-full rounded-lg bg-secondary", className)} />
      }
    >
      <SearchBarForm
        key={pathname}
        setIsSearchOpen={setIsSearchOpen}
        className={className}
        useSelect={useSelect}
      />
    </Suspense>
  );
};

export default SearchBar;
