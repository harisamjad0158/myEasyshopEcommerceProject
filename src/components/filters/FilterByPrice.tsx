"use client";

import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter, useSearchParams } from "next/navigation";
import { ChangeEvent, FormEvent, useState } from "react";
import { priceFilterLabel } from "./price-label";
import { IoIosArrowDown } from "react-icons/io";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

type PriceOption = {
  maxPrice: string;
  minPrice: string;
};

const priceOptions = [
  {
    title: "Under $25",
    minPrice: "",
    maxPrice: "25",
  },
  {
    title: "$25 to $50",
    minPrice: "25",
    maxPrice: "50",
  },
  {
    title: "$50 to $100",
    minPrice: "50",
    maxPrice: "100",
  },
  {
    title: "$100 to $200",
    minPrice: "100",
    maxPrice: "200",
  },
  {
    title: "$200 & Above",
    minPrice: "200",
    maxPrice: "",
  },
];

const FilterByPrize = () => {
  const t = useT();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [priceData, setPriceData] = useState({
    min: "",
    max: "",
  });

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setPriceData((prev) => {
      return {
        ...prev,
        [e.target.name]: e.target.value,
      };
    });
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const { min, max } = priceData;
    // if (!min || !max) return;
    if (min && max && Number(min) > Number(max)) {
      alert("max price must be greater than min");
      return;
    }
    handleActiveParams({ maxPrice: max, minPrice: min });
  };

  const handleActiveParams = ({ maxPrice, minPrice }: PriceOption) => {
    const params = new URLSearchParams(searchParams.toString());

    if (minPrice) params.set("minPrice", minPrice);
    else params.delete("minPrice");
    if (maxPrice) params.set("maxPrice", maxPrice);
    else params.delete("maxPrice");

    router.push(`?${params.toString()}`);
  };

  // Label for the active range, derived from the URL.
  const activeFilter = priceFilterLabel(
    searchParams.get("minPrice"),
    searchParams.get("maxPrice")
  );

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="gap-3">
          <span>{activeFilter || t("Price")}</span>
          <span className="text-base text-muted-foreground">
            <IoIosArrowDown />
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-auto max-w-[250px] p-4 max-h-[70vh] overflow-auto narrowScrollbar">
        <div className="grid gap-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">{t("Filter By Price")}</h4>
            <ul>
              {priceOptions.map((price) => (
                <li key={price.title}>
                  <DropdownMenuItem
                    className="cursor-pointer block py-2 px-3 hover:bg-accent text-muted-foreground w-full h-full"
                    onClick={() => handleActiveParams(price)}
                  >
                    {t(price.title)}
                  </DropdownMenuItem>
                </li>
              ))}
            </ul>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-2 gap-2">
              <div className="grid items-center gap-4">
                {/* <Label htmlFor="Min">Min</Label> */}
                <Input
                  id="Min"
                  placeholder={t("$Min")}
                  className="h-8"
                  name="min"
                  type="number"
                  defaultValue={priceData.min}
                  min={1}
                  onChange={handleChange}
                />
              </div>
              <div className="grid items-center gap-4">
                {/* <Label htmlFor="Max">Max</Label> */}
                <Input
                  id="Max"
                  placeholder={t("$Max")}
                  className="h-8"
                  name="max"
                  min={1}
                  defaultValue={priceData.max}
                  type="number"
                  onChange={handleChange}
                />
              </div>
            </div>
            <Button
              type="submit"
              variant="outline"
              className="uppercase h-8 w-full mt-3"
            >
              <DropdownMenuItem className="w-full flex justify-center items-center cursor-pointer">
                {t("Go")}
              </DropdownMenuItem>
            </Button>
          </form>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default FilterByPrize;
