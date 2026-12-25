import { ELECTRONICS_SHOP } from "./electronics";

/**
 * Storefront navigation config shared by the header, homepage and footer.
 * Only shops that are backed by product data in MongoDB are promoted here;
 * every other existing shop route keeps working and stays reachable via /shops.
 */
export type StorefrontShop = {
  slug: string;
  label: string;
  /** Representative image taken from the existing product catalogue assets. */
  image: string;
  blurb: string;
};

export const STOREFRONT_SHOPS: StorefrontShop[] = [
  { slug: "gadgets", label: "Gadgets", image: "/gadgetsImages/AamazfitGTR3.png", blurb: "Wearables and accessories" },
  { slug: "clothing", label: "Clothing", image: "/clothingImages/blazer1.png", blurb: "Everyday and smart wear" },
  { slug: "grocery", label: "Grocery", image: "/groceryImages/apple.png", blurb: "Pantry and fresh picks" },
  { slug: "bakery", label: "Bakery", image: "/bakeryImages/bakery1.png", blurb: "Breads, cakes and treats" },
  { slug: "makeup", label: "Beauty", image: "/makeupImages/makeup1.png", blurb: "Makeup and skincare" },
  { slug: "bags", label: "Bags", image: "/bagsImages/bag1.png", blurb: "Totes, backpacks and more" },
  { slug: "books", label: "Books", image: "/books/book1.png", blurb: "Novels, magazines and more" },
  { slug: "medicine", label: "Health", image: "/medicineImages/medicine1.png", blurb: "Healthcare essentials" },
];

/** Shops filled from src/data/lifestyle/catalog.json. */
export const LIFESTYLE_SHOPS: StorefrontShop[] = [
  { slug: "shoes", label: "Shoes", image: "/lifestyle/mens-running-shoes.webp", blurb: "Summer, winter and sport" },
  { slug: "perfume", label: "Perfume", image: "/lifestyle/ysl-libre.webp", blurb: "For women and men" },
  { slug: "leather", label: "Leather", image: "/lifestyle/mens-leather-jacket.webp", blurb: "Jackets, wallets and belts" },
  { slug: "gaming", label: "Gaming", image: "/lifestyle/photos/dualsense-controller.webp", blurb: "PlayStation and Xbox" },
  { slug: "computer", label: "Computer", image: "/lifestyle/hp-smart-tank-5100.webp", blurb: "Speakers, printers and more" },
  { slug: "movies", label: "Movies", image: "/lifestyle/super-mario-galaxy-movie.webp", blurb: "Latest films on disc" },
];

export const ALL_SHOPS = [...STOREFRONT_SHOPS, ...LIFESTYLE_SHOPS];

/** Menu order. Gadgets is left out because Mobiles & Electronics contains it. */
const MENU_ORDER = ["clothing", "shoes", "perfume", "leather", "gaming", "computer", "grocery", "books", "movies", "makeup", "bags", "bakery", "medicine"];
export const MENU_SHOPS = MENU_ORDER.map((slug) => ALL_SHOPS.find((shop) => shop.slug === slug)!);

export const shopLabel = (slug: string) =>
  ALL_SHOPS.find((s) => s.slug === slug)?.label ??
  (slug === ELECTRONICS_SHOP.slug ? ELECTRONICS_SHOP.label : undefined) ??
  slug.charAt(0).toUpperCase() + slug.slice(1);

export const formatPrice = (value: number | string | undefined) => {
  const n = Number(value);
  return Number.isFinite(n) ? `$${n.toFixed(2)}` : "";
};
