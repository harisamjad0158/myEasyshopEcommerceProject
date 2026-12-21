import { formatPrice, shopLabel } from "@/lib/storefront";
import { EmblaOptionsType } from "embla-carousel";
import { ChevronRight, PackageCheck, Wallet } from "lucide-react";
import Link from "next/link";
import AddToCartBtnWrapper from "./AddToCartWrapper";
import AddToWishlist from "./AddToWishlist";
import Counter from "./Counter";
import RatingStar from "./RatingStar";
import SelectVariants from "./SelectVariants";
import ProductImageSlider from "./sliders/ProductImageSlider";

type SingleProductProps = {
  product: SingleProductType;
};

const OPTIONS: EmblaOptionsType = {};

const SingleProduct = ({ product }: SingleProductProps) => {
  const {
    _id,
    title,
    image,
    shop_category,
    categories,
    unit_of_measure,
    price,
    rating,
  } = product;

  const hasColors = Array.isArray(product.colors) && product.colors.length > 0;
  const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
  const needsVariants = shop_category === "clothing";
  const variantsUnavailable = needsVariants && (!hasColors || !hasSizes);
  const hasOldPrice =
    typeof product.oldPrice === "number" && product.oldPrice > price;
  const inStock = typeof product.amount === "number" && product.amount > 0;

  return (
    <div className="es-container pb-12 pt-6">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-foreground/70">
          <li>
            <Link href="/" className="hover:text-foreground">
              Home
            </Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <li>
            <Link href={`/shops/${shop_category}`} className="hover:text-foreground">
              {shopLabel(shop_category)}
            </Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <li aria-current="page" className="line-clamp-1 font-medium text-foreground">
            {title}
          </li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-8 md:grid-cols-2 lg:gap-14">
        <div className="product-gallery w-full">
          <div className="rounded-2xl bg-secondary p-4 sm:p-6">
            <ProductImageSlider images={image} options={OPTIONS} />
          </div>
        </div>

        <div className="min-w-0">
          <Link
            href={`/shops/${shop_category}`}
            className="es-eyebrow hover:underline"
          >
            {shopLabel(shop_category)}
          </Link>
          <div className="mt-2 flex items-start justify-between gap-4">
            <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">
              {title}
            </h1>
            <AddToWishlist product={product} />
          </div>

          {typeof rating === "number" && rating > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <RatingStar ratingNumber={rating} className="text-base" />
              <span className="text-sm text-muted-foreground">
                {rating.toFixed(1)} out of 5
              </span>
            </div>
          )}

          <div className="mt-5 flex items-baseline gap-3">
            <p className="text-3xl font-bold" data-testid="pdp-price">
              {formatPrice(price)}
            </p>
            {hasOldPrice && (
              <del className="text-base text-muted-foreground">
                <span className="sr-only">Was </span>
                {formatPrice(product.oldPrice)}
              </del>
            )}
            {unit_of_measure && (
              <span className="text-sm text-muted-foreground">
                per {unit_of_measure}
              </span>
            )}
          </div>

          <p
            className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${
              inStock ? "bg-secondary text-success" : "bg-secondary text-destructive"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${inStock ? "bg-success" : "bg-destructive"}`}
              aria-hidden="true"
            />
            {inStock
              ? `In stock · ${product.amount} ${unit_of_measure || "units"} available`
              : "Out of stock"}
          </p>

          {product?.description && (
            <p className="mt-5 leading-relaxed text-foreground/80">
              {product.description}
            </p>
          )}

          {(hasColors || hasSizes) && (
            <div className="mt-6 flex flex-wrap gap-4">
              {hasColors && (
                <div>
                  <p className="mb-1.5 text-sm font-medium">Colour</p>
                  <SelectVariants colors={product.colors} productId={_id} />
                </div>
              )}
              {hasSizes && (
                <div>
                  <p className="mb-1.5 text-sm font-medium">Size</p>
                  <SelectVariants sizes={product.sizes} productId={_id} />
                </div>
              )}
            </div>
          )}

          <div className="mt-6 border-t border-border pt-6">
            <p className="mb-2 text-sm font-medium" id="qty-label">
              Quantity
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Counter
                quantity={product?.amount}
                product={{
                  _id,
                  title,
                  image: [image[0]],
                  price,
                  unit_of_measure,
                  shop_category,
                }}
              />

              <AddToCartBtnWrapper
                btnStyle="withoutCounter"
                product={{
                  _id,
                  title,
                  description: product.description || "",
                  price,
                  categories: product.categories || [],
                  image,
                  unit_of_measure,
                  shop_category,
                }}
              />
            </div>
            {variantsUnavailable && (
              <p className="mt-3 text-sm text-foreground/70" role="note">
                This item needs a colour and size before it can be added to the
                cart, and none are listed for it yet.
              </p>
            )}
          </div>

          <ul className="mt-6 grid gap-3 rounded-xl border border-border p-4 text-sm sm:grid-cols-2">
            <li className="flex items-center gap-2.5">
              <Wallet className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Cash on delivery
            </li>
            <li className="flex items-center gap-2.5">
              <PackageCheck className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              Tracked in your order history
            </li>
          </ul>

          {categories?.length > 0 && (
            <p className="mt-6 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">Categories:</span>
              {categories.map((item) => (
                <Link
                  href={`/shops/${shop_category}/${item}`}
                  key={item}
                  className="es-chip capitalize"
                >
                  {item}
                </Link>
              ))}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SingleProduct;
