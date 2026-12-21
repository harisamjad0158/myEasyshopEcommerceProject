"use client";

import { ReactNode, Suspense } from "react";
import ShopSelect from "../ShopSelect";
import ClearFilter from "./ClearFilter";
import FilterByColors from "./FilterByColors";
import FilterByPrize from "./FilterByPrice";
import MobileFilter from "./MobileFilter";
import SortBy, { SortByProps } from "./SortBy";
import Skeleton from "../loader/Skeleton";

type SortBy =
  | {
      useSortBy?: true;
      sortingOptions?: SortByProps;
    }
  | { useSortBy?: false };

export type FilterOptions = {
  useColor?: boolean;
  usePrice?: boolean;
  useClear?: boolean;
  useCategory?: boolean;
  sidebar?: ReactNode;
} & SortBy;

const FilterNav = ({
  useClear = true,
  useSortBy = true,
  usePrice,
  useColor,
  sidebar,
}: FilterOptions) => {
  return (
    <Suspense
      fallback={
        <div className="flex gap-4 items-center flex-wrap">
          <Skeleton className="w-[60px] h-[40px] rounded-full" />
          <Skeleton className="w-[60px] h-[40px] rounded-full" />
          <Skeleton className="w-[60px] h-[40px] rounded-full" />
        </div>
      }
    >
      <div
        className="w-full border-b border-border pb-4"
        role="toolbar"
        aria-label="Filter and sort products"
      >
        <div className="hidden flex-wrap items-center justify-end gap-3 sm:flex">
          {useClear && <ClearFilter />}
          {sidebar}
          {useColor && <FilterByColors />}
          {usePrice && <FilterByPrize />}
          {useSortBy && <SortBy />}
        </div>

        <div className="flex items-center justify-between gap-3 sm:hidden">
          <MobileFilter />
          <ShopSelect />
        </div>
      </div>
    </Suspense>
  );
};

export default FilterNav;
