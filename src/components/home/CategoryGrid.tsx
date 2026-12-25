"use client";

import { useT } from "@/lib/i18n/client";
import { ELECTRONICS_SHOP } from "@/lib/electronics";
import { MENU_SHOPS } from "@/lib/storefront";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const tiles = [
  { ...ELECTRONICS_SHOP, blurb: "Phones, tablets and gadgets" },
  ...MENU_SHOPS,
];

const CategoryGrid = () => {
  const t = useT();
  return (
  <section className="es-container es-section" aria-labelledby="categories-title">
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <p className="es-eyebrow">{t("Categories")}</p>
        <h2 id="categories-title" className="es-heading mt-1.5">
          {t("Shop by category")}
        </h2>
      </div>
      <Link href="/shops" className="es-link hidden text-sm sm:inline-flex">
        {t("All shops")}
      </Link>
    </div>

    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 lg:gap-4">
      {tiles.map((shop) => (
        <li key={shop.slug}>
          <Link
            href={`/shops/${shop.slug}`}
            className="group flex h-full flex-col items-center rounded-xl border border-border bg-card p-4 text-center transition-all hover:border-foreground/20 hover:shadow-card-hover"
          >
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary transition-colors group-hover:bg-brand-soft">
              <Image
                src={shop.image}
                alt=""
                width={64}
                height={64}
                className="es-product-img h-14 w-14 object-contain"
              />
            </span>
            <span className="mt-3 text-sm font-semibold">{t(shop.label)}</span>
            <span className="mt-0.5 hidden text-xs text-muted-foreground sm:block">
              {t(shop.blurb)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
    <Link
      href="/shops"
      className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold sm:hidden"
    >
      {t("All shops")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  </section>
);
};

export default CategoryGrid;
