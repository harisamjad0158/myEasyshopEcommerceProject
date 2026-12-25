"use client";

import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import colors from "@/data/colors.json";
import { DropdownMenuItem } from "@radix-ui/react-dropdown-menu";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { IoIosArrowDown } from "react-icons/io";

type Color = {
  title: string;
  img: string;
};

const FilterByColors = () => {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set(name, value);

      return params.toString();
    },
    [searchParams]
  );

  // The active colour is derived from the URL.
  const activeParams = searchParams.get("color");
  const activeColor: Color | undefined = activeParams
    ? colors.find((color) => color.title.toLowerCase() === activeParams)
    : undefined;

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="flex gap-3 items-center">
          {activeColor && (
            <Image src={activeColor.img} width={24} height={24} alt={t("colors")} />
          )}
          {activeColor && <p>{t(activeColor.title)}</p>}
          {!activeColor && <p>{t("Colors")}</p>}
          <span className="text-base text-muted-foreground">
            <IoIosArrowDown />
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56">
        <DropdownMenuLabel>{t("Filter By Colors")}</DropdownMenuLabel>
        <DropdownMenuSeparator />

        <div className="flex gap-2 items-center flex-wrap p-3">
          {colors.map((color) => (
            <DropdownMenuItem
              title={t(color.title)}
              key={color.title}
              className="h-6 w-6 rounded-full cursor-pointer"
              onClick={() => {
                router.push(
                  pathname +
                    "?" +
                    createQueryString("color", color.title.toLowerCase())
                );
              }}
            >
              <Image src={color.img} alt={t(color.title)} width={24} height={24} />
            </DropdownMenuItem>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default FilterByColors;
