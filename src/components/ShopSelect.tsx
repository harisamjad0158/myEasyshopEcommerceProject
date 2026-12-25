"use client";

import { useT } from "@/lib/i18n/client";
import shops from "@/data/shops.json";
import { ChevronDown } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

/**
 * Mobile shop switcher. The active shop is derived from the URL and navigation
 * only happens on an explicit choice (the previous version pushed
 * "/shops/Select Shop" on mount, which redirected every shop page to a 404).
 */
const ShopSelect = () => {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const current = shops.find((s) => pathname.startsWith(`/shops/${s.title}`));

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        className="flex h-10 items-center gap-1.5 rounded-lg border border-input bg-background px-3 text-sm font-medium capitalize"
        aria-label={t("Switch shop")}
      >
        {current ? ("label" in current && current.label ? t(current.label) : t(current.title)) : t("Switch shop")}
        <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[60vh] overflow-auto narrowScrollbar">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-3 text-muted-foreground">{t("Shops")}</DropdownMenuLabel>
          {shops.map((shop) => (
            <DropdownMenuItem
              key={shop.title}
              className="cursor-pointer px-3 capitalize"
              onClick={() => router.push(`/shops/${shop.title}`)}
            >
              {"label" in shop && shop.label ? t(shop.label) : t(shop.title)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ShopSelect;
