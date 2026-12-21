"use client";

import { cn } from "@/lib/utils";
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
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const hintId = useId();
  const [searchValue, setSearchValue] = useState(
    searchParams.get("q")?.toString() ?? ""
  );
  const [selectedShop, setSelectedShop] = useState<string | undefined>(
    shopFromPath(pathname)
  );
  const [hint, setHint] = useState("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const term = searchValue.trim();
    if (!term) {
      setHint("Type a product name to search.");
      return;
    }
    if (!selectedShop) {
      setHint("Choose a category to search in.");
      return;
    }
    setHint("");
    router.push(`/shops/${selectedShop}?q=${encodeURIComponent(term)}`);
    setIsSearchOpen?.(false);
  };

  return (
    <div className={cn("relative w-full", className)}>
      <form
        role="search"
        aria-label="Product search"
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
              aria-label="Search category"
              className="h-full w-auto min-w-[112px] max-w-[150px] gap-1 rounded-none border-0 border-r border-input bg-transparent px-3 text-sm font-medium capitalize focus:ring-0"
            >
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel className="text-muted-foreground">
                  Search in
                </SelectLabel>
                {shops.map((shop) => (
                  <SelectItem
                    value={shop.title}
                    key={shop.title}
                    className="capitalize"
                  >
                    {shop.title}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}

        <label htmlFor={`${hintId}-q`} className="sr-only">
          Search products
        </label>
        <input
          id={`${hintId}-q`}
          name="q"
          placeholder="Search for products…"
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          type="search"
          autoComplete="off"
          value={searchValue}
          aria-describedby={hint ? hintId : undefined}
          onChange={(e) => {
            setSearchValue(e.target.value);
            if (hint) setHint("");
          }}
        />

        <button
          type="submit"
          aria-label="Search"
          className="mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground transition-colors hover:bg-[#F0B800]"
        >
          <Search className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
      {hint && (
        <p
          id={hintId}
          role="status"
          className="absolute left-0 top-full z-10 mt-1.5 rounded-md bg-ink px-2.5 py-1 text-xs font-medium text-background shadow-card"
        >
          {hint}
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
