import { getT } from "@/lib/i18n/server";
import { ELECTRONICS_SHOP } from "@/lib/electronics";
import { ALL_SHOPS } from "@/lib/storefront";
import { ArrowRight } from "lucide-react";
import { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

const shops = [
  { ...ELECTRONICS_SHOP, blurb: "Phones, tablets and gadgets" },
  ...ALL_SHOPS,
  {
    slug: "furniture",
    label: "Furniture",
    image: "/icons/sofa.png",
    blurb: "Home and living",
  },
];

export const metadata: Metadata = {
  title: "All shops | EasyShop",
  description:
    "Browse every EasyShop store: electronics, shoes, perfume, leather, gaming, computer, films, books, clothing, grocery and more.",
};

const ShopsPage = async () => {
  const t = await getT();
  return (
    <div className="pb-16">
      <div className="border-b border-border bg-secondary">
        <div className="es-container py-9">
          <p className="es-eyebrow">{t("Shops")}</p>
          <h1 className="mt-2 text-3xl font-semibold md:text-4xl">{t("All shops")}</h1>
          <p className="mt-1.5 text-foreground/70">
            {t("Pick a shop to browse its products, filters and search.")}
          </p>
        </div>
      </div>

      <ul className="es-container mt-8 grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {shops.map((shop) => (
          <li key={shop.slug}>
            <Link
              href={`/shops/${shop.slug}`}
              className="group flex items-center gap-5 rounded-xl border border-border bg-card p-5 transition-all hover:border-foreground/20 hover:shadow-card-hover"
            >
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-secondary transition-colors group-hover:bg-brand-soft">
                <Image
                  src={shop.image}
                  width={64}
                  height={64}
                  alt=""
                  className="es-product-img h-14 w-14 object-contain"
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">{t(shop.label)}</span>
                <span className="block text-sm text-muted-foreground">{t(shop.blurb)}</span>
              </span>
              <ArrowRight
                className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ShopsPage;
