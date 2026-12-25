"use client";

import { useT } from "@/lib/i18n/client";
import { toggleFilterOpen } from "@/lib/features/sidebar/sidebarSlice";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ELECTRONICS_SLUG, ELECTRONICS_SORT_OPTIONS } from "@/lib/electronics";
import { FaCheck } from "react-icons/fa6";
import { useDispatch } from "react-redux";

const defaultOptions = [
  {
    name: "Name (A-Z)",
    value: "title_asc",
    sortField: "title",
    order: "asc",
  },
  {
    name: "Name (Z-A)",
    value: "title_desc",
    sortField: "title",
    order: "desc",
  },
  {
    name: "Price (Low to High)",
    value: "price_asc",
    sortField: "price",
    order: "asc",
  },
  {
    name: "Price (High to Low)",
    value: "price_desc",
    sortField: "price",
    order: "desc",
  },
  {
    name: "Popularity",
    value: "popularity",
    sortField: "rating",
    order: "desc",
  },
];

const SortByMobile = () => {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();
  const options = pathname.startsWith(`/shops/${ELECTRONICS_SLUG}`)
    ? ELECTRONICS_SORT_OPTIONS
    : defaultOptions;

  // The selected option is derived from the URL.
  const sortParam = searchParams.get("sort");
  const orderParam = searchParams.get("order");
  const selectedValue =
    options.find(
      (option) => option.sortField === sortParam && option.order === orderParam
    )?.value ?? "";

  const handleValueChange = (value: string) => {
    const option = options.find(
      item => item.value === value
    );

    if (!option) return;
    const params = new URLSearchParams(searchParams.toString());

    params.set("sort", option.sortField);
    params.set("order", option.order);
    params.set("page", "1");

    router.push(`${pathname}?${params.toString()}`);
    dispatch(toggleFilterOpen());
  };


  return (
    <ul className="mt-2 bg-background">
      {options.map((opt) => (
        <li
          key={opt.value}
          className={`${
            opt.value === selectedValue
              ? "text-foreground"
              : "text-muted-foreground"
          } px-3 py-2 rounded-lg cursor-pointer flex gap-2 items-center hover:bg-accent`}
          onClick={() => handleValueChange(opt.value)}
        >
          <span
            className={`${
              opt.value === selectedValue ? "visible" : "invisible"
            } text-base`}
          >
            <FaCheck />
          </span>

          <span>{t(opt.name)}</span>
        </li>
      ))}
    </ul>
  );
};

export default SortByMobile;
