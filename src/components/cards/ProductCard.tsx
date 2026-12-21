import StoreProductCard from "./StoreProductCard";

export type ProductCardVariants =
  | "default"
  | "style-1"
  | "style-2"
  | "style-3"
  | "book-card";

type ProductCardProps = {
  variants?: ProductCardVariants;
  product: AllProduct | SingleProductType;
};

/**
 * Kept for API compatibility with layoutSettings: every variant now renders the
 * unified storefront card; books keep a portrait image ratio.
 */
const ProductCard = ({ variants = "default", product }: ProductCardProps) => (
  <StoreProductCard
    product={product as AllProduct}
    ratio={variants === "book-card" ? "portrait" : "square"}
  />
);

export default ProductCard;
