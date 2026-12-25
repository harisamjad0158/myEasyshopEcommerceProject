import categoryData from "@/data/categories.json";

/**
 * Mobiles & Electronics navigation taxonomy, shared by the mega menu, the
 * mobile menu, the shop sidebar and the homepage.
 *
 * Kept separate from STOREFRONT_SHOPS so the eight existing storefront shops
 * (and the contracts that depend on them) are unchanged.
 * Subcategory slugs match the `categories` values written by
 * scripts/catalog/import-electronics.mjs.
 */
export const ELECTRONICS_SLUG = "mobile-electronics";

export const ELECTRONICS_SHOP = {
  slug: ELECTRONICS_SLUG,
  label: "Mobiles & Electronics",
  image: "/electronics/photos/samsung-galaxy-s26-ultra.webp",
  blurb:
    "Smartphones, tablets and accessories from Apple, Samsung, Google and more. Specifications from official manufacturer pages; prices and stock are demonstration values.",
} as const;

export type ElectronicsSubcategory = { slug: string; label: string };
export type ElectronicsGroup = {
  slug: string;
  label: string;
  subcategories: ElectronicsSubcategory[];
};

export const ELECTRONICS_GROUPS: ElectronicsGroup[] = [
  {
    slug: "samsung-smartphones",
    label: "Samsung Smartphones",
    subcategories: [
      { slug: "galaxy-s", label: "Galaxy S Series" },
      { slug: "galaxy-ultra", label: "Galaxy Ultra" },
      { slug: "galaxy-z-fold", label: "Galaxy Z Fold" },
      { slug: "galaxy-z-flip", label: "Galaxy Z Flip" },
      { slug: "galaxy-a", label: "Galaxy A Series" },
      { slug: "galaxy-fe", label: "Galaxy FE" },
    ],
  },
  {
    slug: "android-smartphones",
    label: "Other Android Phones",
    subcategories: [
      { slug: "google-pixel", label: "Google Pixel" },
      { slug: "oneplus", label: "OnePlus" },
      { slug: "xiaomi", label: "Xiaomi" },
      { slug: "motorola", label: "Motorola" },
      { slug: "nothing", label: "Nothing" },
    ],
  },
  {
    slug: "apple-iphones",
    label: "Apple iPhones",
    subcategories: [
      { slug: "iphone-standard", label: "iPhone" },
      { slug: "iphone-pro", label: "iPhone Pro" },
      { slug: "iphone-pro-max", label: "iPhone Pro Max" },
      { slug: "iphone-other", label: "Other iPhone Models" },
    ],
  },
  {
    slug: "samsung-tablets",
    label: "Samsung Tablets",
    subcategories: [
      { slug: "galaxy-tab-s", label: "Galaxy Tab S" },
      { slug: "galaxy-tab-ultra", label: "Galaxy Tab Ultra" },
      { slug: "galaxy-tab-fe", label: "Galaxy Tab FE" },
      { slug: "galaxy-tab-a", label: "Galaxy Tab A" },
    ],
  },
  {
    slug: "apple-ipads",
    label: "Apple iPads",
    subcategories: [
      { slug: "ipad-pro", label: "iPad Pro" },
      { slug: "ipad-air", label: "iPad Air" },
      { slug: "ipad-mini", label: "iPad mini" },
      { slug: "ipad", label: "iPad" },
    ],
  },
  {
    slug: "mobile-accessories",
    label: "Mobile Accessories",
    subcategories: [
      { slug: "apple-airpods", label: "Apple AirPods" },
      { slug: "galaxy-buds", label: "Samsung Galaxy Buds" },
      { slug: "wireless-headphones", label: "Wireless Headphones" },
      { slug: "apple-watch", label: "Apple Watch" },
      { slug: "galaxy-watch", label: "Samsung Galaxy Watch" },
      { slug: "phone-cases", label: "Phone Cases" },
      { slug: "tablet-cases", label: "Tablet Cases" },
      { slug: "screen-protectors", label: "Screen Protectors" },
      { slug: "usb-c-chargers", label: "USB-C Chargers" },
      { slug: "wireless-chargers", label: "Wireless Chargers" },
      { slug: "magsafe", label: "MagSafe-Compatible" },
      { slug: "cables", label: "Charging Cables" },
      { slug: "power-banks", label: "Power Banks" },
      { slug: "apple-pencil", label: "Apple Pencil" },
      { slug: "s-pen", label: "Samsung S Pen" },
      { slug: "tablet-keyboards", label: "Tablet Keyboards" },
      { slug: "phone-stands", label: "Phone Stands" },
    ],
  },
];

export const electronicsHref = (category?: string) =>
  category ? `/shops/${ELECTRONICS_SLUG}/${category}` : `/shops/${ELECTRONICS_SLUG}`;

/**
 * Gadgets keeps its own shop pages (/shops/gadgets/...) but is offered inside
 * the Mobiles & Electronics menus.
 */
export const GADGETS_MENU = {
  label: "Gadgets",
  href: "/shops/gadgets",
  image: "/gadgetsImages/AamazfitGTR3.png",
  items: categoryData.categories.gadgets.map((item) => ({
    label: item.name,
    href: item.search_link,
    icon: item.img,
  })),
};

/** Label for a group or subcategory slug, or undefined when it is not part of the taxonomy. */
export function electronicsCategoryLabel(slug: string): string | undefined {
  for (const group of ELECTRONICS_GROUPS) {
    if (group.slug === slug) return group.label;
    const sub = group.subcategories.find((s) => s.slug === slug);
    if (sub) return sub.label;
  }
  return undefined;
}

export const isElectronicsCategory = (slug: string) =>
  electronicsCategoryLabel(slug) !== undefined;

/**
 * Editorial picks (originalIds). "Latest" is a curated list of each brand's
 * current flagship from the catalogue, not a claimed release date.
 */
export const LATEST_SMARTPHONE_IDS = [
  "elec-apple-iphone-18-pro",
  "elec-samsung-galaxy-s26-ultra",
  "elec-google-pixel-11-pro",
  "elec-samsung-galaxy-z-fold8",
  "elec-apple-iphone-air",
  "elec-oneplus-15",
  "elec-nothing-phone-3",
  "elec-motorola-razr-70-ultra",
] as const;

export const FEATURED_ELECTRONICS_IDS = [
  "elec-apple-ipad-pro-13-m5",
  "elec-samsung-galaxy-tab-s12-ultra",
  "elec-apple-airpods-pro-3",
  "elec-samsung-galaxy-watch-ultra2",
  "elec-apple-watch-ultra-4",
  "elec-samsung-galaxy-buds4-pro",
  "elec-apple-pencil-pro",
  "elec-samsung-magnet-wireless-charger-25w",
] as const;

/** Homepage collections: each is a plain product query on the electronics shop. */
export const ELECTRONICS_HOME_SECTIONS = [
  { id: "latest-smartphones", eyebrow: "New generation", title: "Latest Smartphones", query: { ids: LATEST_SMARTPHONE_IDS.join(",") }, orderIds: LATEST_SMARTPHONE_IDS, href: electronicsHref() },
  { id: "samsung-galaxy", eyebrow: "Samsung", title: "Samsung Galaxy Collection", query: { categories: "samsung-smartphones", sort: "price:desc" }, href: electronicsHref("samsung-smartphones") },
  { id: "apple-iphone", eyebrow: "Apple", title: "Apple iPhone Collection", query: { categories: "apple-iphones", sort: "price:desc" }, href: electronicsHref("apple-iphones") },
  { id: "android-phones", eyebrow: "Android", title: "Explore Android Phones", query: { categories: "android-smartphones", sort: "releaseYear:desc" }, href: electronicsHref("android-smartphones") },
  { id: "galaxy-tablets", eyebrow: "Samsung", title: "Samsung Galaxy Tablets", query: { categories: "samsung-tablets", sort: "price:desc" }, href: electronicsHref("samsung-tablets") },
  { id: "apple-ipad", eyebrow: "Apple", title: "Apple iPad Collection", query: { categories: "apple-ipads", sort: "price:desc" }, href: electronicsHref("apple-ipads") },
  { id: "mobile-accessories", eyebrow: "Accessories", title: "Mobile Accessories", query: { categories: "mobile-accessories", sort: "title:asc" }, href: electronicsHref("mobile-accessories") },
  { id: "featured-electronics", eyebrow: "Editor's picks", title: "Featured Electronics", query: { ids: FEATURED_ELECTRONICS_IDS.join(",") }, orderIds: FEATURED_ELECTRONICS_IDS, href: electronicsHref() },
] as const;

/** Brands that have products in the catalogue, for "Shop by brand". */
export const ELECTRONICS_BRANDS = ["Apple", "Samsung", "Google", "OnePlus", "Nothing", "Motorola"] as const;

/** Sorting choices for the electronics shop (adds "Latest releases"). */
export const ELECTRONICS_SORT_OPTIONS = [
  { name: "Latest releases", value: "releaseYear_desc", sortField: "releaseYear", order: "desc" },
  { name: "Price (Low > High)", value: "price_asc", sortField: "price", order: "asc" },
  { name: "Price (High > Low)", value: "price_desc", sortField: "price", order: "desc" },
  { name: "Name (A-Z)", value: "title_asc", sortField: "title", order: "asc" },
  { name: "Name (Z-A)", value: "title_desc", sortField: "title", order: "desc" },
];

/** Product types that can sensibly be compared with each other. */
export function compareFamily(productType?: string): string {
  switch (productType) {
    case "smartphone":
      return "phones";
    case "tablet":
      return "tablets";
    case "earbuds":
    case "headphones":
      return "audio";
    case "smartwatch":
      return "watches";
    default:
      return productType ? `accessory:${productType}` : "other";
  }
}

export const COMPARE_LIMIT = 4;
