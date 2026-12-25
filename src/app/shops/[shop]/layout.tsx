import { getT } from "@/lib/i18n/server";
import FilterNav from "@/components/filters/FilterNav";
import SidebarOne from "@/components/sidebars/SidebarOne";
import SidebarTwo from "@/components/sidebars/SidebarTwo";
import {
  ElectronicsMobileFilters,
  ElectronicsSidebar,
} from "@/components/electronics/ElectronicsSidebar";
import { ELECTRONICS_SHOP } from "@/lib/electronics";
import layoutSettings from "@/lib/layoutSettings";
import { ALL_SHOPS, shopLabel } from "@/lib/storefront";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import React from "react";

type LayoutProps = Readonly<{
  children: React.ReactNode;
  params: Promise<{ shop: string }>;
}>;

// Dynamic metadata
export async function generateMetadata({ params }: LayoutProps) {
  const { shop } = await params;
  return {
    title: `${shopLabel(shop)} | EasyShop`,
  };
}

// generate static site params for all shops
export async function generateStaticParams() {
  return Object.keys(layoutSettings).map((shop) => ({ shop }));
}

// Shops whose catalogue uses the device-style sidebar (unchanged from the original layouts).
const SIDEBAR_TWO_SHOPS = new Set(["gadgets", "furniture"]);

const ShopLayout = async ({ children, params }: LayoutProps) => {
  const t = await getT();
  const { shop } = await params;
  const settings = layoutSettings?.[shop];

  if (!settings) {
    return notFound();
  }

  const label = shopLabel(shop);
  const isElectronics = shop === ELECTRONICS_SHOP.slug;
  const blurb =
    ALL_SHOPS.find((s) => s.slug === shop)?.blurb ??
    (isElectronics ? ELECTRONICS_SHOP.blurb : undefined) ??
    `Browse the ${label.toLowerCase()} shop.`;
  const Sidebar = SIDEBAR_TWO_SHOPS.has(shop) ? SidebarTwo : SidebarOne;

  return (
    <div className={`${shop}-layout`}>
      <div className="border-b border-border bg-secondary">
        <div className="es-container py-7 md:py-9">
          <nav aria-label={t("Breadcrumb")}>
            <ol className="flex items-center gap-1.5 text-sm text-foreground/70">
              <li>
                <Link href="/" className="hover:text-foreground">
                  {t("Home")}
                </Link>
              </li>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <li>
                <Link href="/shops" className="hover:text-foreground">
                  {t("Shops")}
                </Link>
              </li>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              <li aria-current="page" className="font-medium text-foreground">
                {t(label)}
              </li>
            </ol>
          </nav>
          <h1 className="mt-3 text-3xl font-semibold md:text-4xl">{t(label)}</h1>
          <p className="mt-1.5 max-w-3xl text-foreground/70">{t(blurb)}</p>
        </div>
      </div>

      {isElectronics ? (
        <div className="es-container flex gap-8 pb-16 pt-6">
          <ElectronicsSidebar />
          <div className="min-w-0 flex-1">
            <FilterNav {...settings.filterOptions} />
            <ElectronicsMobileFilters />
            {children}
          </div>
        </div>
      ) : (
        <div className="es-container flex gap-8 pb-16 pt-6">
          <Sidebar />
          <div className="min-w-0 flex-1">
            <FilterNav
              {...settings.filterOptions}
              sidebar={<Sidebar isMobile={true} />}
            />
            {children}
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopLayout;
