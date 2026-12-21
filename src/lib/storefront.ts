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
  { slug: "books", label: "Books", image: "/books/book1.png", blurb: "Reading collections" },
  { slug: "medicine", label: "Health", image: "/medicineImages/medicine1.png", blurb: "Healthcare essentials" },
];

export const shopLabel = (slug: string) =>
  STOREFRONT_SHOPS.find((s) => s.slug === slug)?.label ??
  slug.charAt(0).toUpperCase() + slug.slice(1);

export const formatPrice = (value: number | string | undefined) => {
  const n = Number(value);
  return Number.isFinite(n) ? `$${n.toFixed(2)}` : "";
};
