"use client";

import { useT } from "@/lib/i18n/client";
import colors from "@/data/colors.json";
import { toggleFilterOpen } from "@/lib/features/sidebar/sidebarSlice";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { useDispatch } from "react-redux";

const FilterByMobileColors = () => {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();

  const createQueryString = useCallback(
    (name: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set(name, value);

      return params.toString();
    },
    [searchParams]
  );

  return (
    <div className="filterby-colors">
      {/* <h2 className="font-semibold text-xl">Filter By Colors</h2> */}
      <div className="flex gap-2 items-center flex-wrap p-3 bg-accent pt-3">
        {colors.map((color) => (
          <div
            title={t(color.title)}
            key={color.title}
            className="h-6 w-6 rounded-full cursor-pointer"
            onClick={() => {
              router.push(
                pathname +
                  "?" +
                  createQueryString("color", color.title.toLowerCase())
              );
              dispatch(toggleFilterOpen());
            }}
          >
            <Image src={color.img} alt={t(color.title)} width={24} height={24} />
          </div>
        ))}
      </div>
    </div>
  );
};

export default FilterByMobileColors;
