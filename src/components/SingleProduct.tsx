"use client";

import { handleColorChange, handleSizeChange } from "@/lib/features/cart/cartSlice";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { useLocale, useT } from "@/lib/i18n/client";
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
import ElectronicsDetails from "./electronics/ElectronicsDetails";
import ElectronicsVariants from "./electronics/ElectronicsVariants";
import { ELECTRONICS_SLUG, electronicsCategoryLabel } from "@/lib/electronics";

type SingleProductProps = {
  product: SingleProductType;
};

const OPTIONS: EmblaOptionsType = {};

const SingleProduct = ({ product }: SingleProductProps) => {
  const t = useT();
  const locale = useLocale();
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

  // A choice made on another product must not carry over to this one.
  const dispatch = useDispatch();
  useEffect(() => {
    dispatch(handleColorChange(undefined));
    dispatch(handleSizeChange(undefined));
  }, [_id, dispatch]);

  const isElectronics = shop_category === ELECTRONICS_SLUG;
  const hasColors = Array.isArray(product.colors) && product.colors.length > 0;
  const hasSizes = Array.isArray(product.sizes) && product.sizes.length > 0;
  const hasOldPrice =
    typeof product.oldPrice === "number" && product.oldPrice > price;
  const inStock = typeof product.amount === "number" && product.amount > 0;

  return (
    <div className="es-container pb-12 pt-6">
      <nav aria-label={t("Breadcrumb")}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-foreground/70">
          <li>
            <Link href="/" className="hover:text-foreground">
              {t("Home")}
            </Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <li>
            <Link href={`/shops/${shop_category}`} className="hover:text-foreground">
              {t(shopLabel(shop_category))}
            </Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <li aria-current="page" className="line-clamp-1 font-medium text-foreground">
            {t(title)}
          </li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-8 md:grid-cols-2 lg:gap-14">
        <div className="product-gallery w-full">
          <div className="es-image-well rounded-2xl p-4 sm:p-6">
            <ProductImageSlider title={t(title)} images={image} options={OPTIONS} />
          </div>
        </div>

        <div className="min-w-0">
          <Link
            href={`/shops/${shop_category}`}
            className="es-eyebrow hover:underline"
          >
            {isElectronics && product.brand
              ? `${product.brand} · ${t(shopLabel(shop_category))}`
              : t(shopLabel(shop_category))}
          </Link>
          <div className="mt-2 flex items-start justify-between gap-4">
            <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">
              {t(title)}
            </h1>
            <AddToWishlist product={product} />
          </div>

          {typeof rating === "number" && rating > 0 && (
            <div className="mt-3 flex items-center gap-2">
              <RatingStar ratingNumber={rating} className="text-base" />
              <span className="text-sm text-muted-foreground">
                {rating.toFixed(1)} {t("out of 5")}
              </span>
            </div>
          )}

          <div className="mt-5 flex items-baseline gap-3">
            <p className="text-3xl font-bold" data-testid="pdp-price">
              {formatPrice(price)}
            </p>
            {hasOldPrice && (
              <del className="text-base text-muted-foreground">
                <span className="sr-only">{t("Was")} </span>
                {formatPrice(product.oldPrice)}
              </del>
            )}
            {unit_of_measure && !isElectronics && (
              <span className="text-sm text-muted-foreground">
                {t("per")} {t(unit_of_measure)}
              </span>
            )}
            {isElectronics && product.isDemoPrice && (
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-foreground/80">
                {t("Demo price")}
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
              ? t("In stock · {amount} {v} available", { amount: product.amount, v: t(unit_of_measure || "units") })
              : t("Out of stock")}
            {isElectronics && product.isDemoStock && (
              <span className="font-normal text-muted-foreground">{t("(demo stock)")}</span>
            )}
          </p>

          {product?.description && (
            <p className="mt-5 leading-relaxed text-foreground/80">
              {locale === "de" && product.descriptionDe ? product.descriptionDe : t(product.description)}
            </p>
          )}

          {isElectronics && (hasColors || hasSizes) && (
            <ElectronicsVariants
              productId={_id}
              colors={product.colors}
              storage={product.sizes}
            />
          )}

          {!isElectronics && (hasColors || hasSizes) && (
            <div className="mt-6 flex flex-wrap gap-4">
              {hasColors && (
                <div>
                  <p className="mb-1.5 text-sm font-medium">{t("Colour")}</p>
                  <SelectVariants colors={product.colors} productId={_id} />
                </div>
              )}
              {hasSizes && (
                <div>
                  <p className="mb-1.5 text-sm font-medium">{t("Size")}</p>
                  <SelectVariants sizes={product.sizes} productId={_id} />
                </div>
              )}
            </div>
          )}

          <div className="mt-6 border-t border-border pt-6">
            <p className="mb-2 text-sm font-medium" id="qty-label">
              {t("Quantity")}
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
                  description: t(product.description) || "",
                  price,
                  categories: product.categories || [],
                  image,
                  unit_of_measure,
                  shop_category,
                  colors: product.colors,
                  sizes: product.sizes,
                }}
              />
            </div>
          </div>

          <ul className="mt-6 grid gap-3 rounded-xl border border-border p-4 text-sm sm:grid-cols-2">
            <li className="flex items-center gap-2.5">
              <Wallet className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              {t("Cash on delivery")}
            </li>
            <li className="flex items-center gap-2.5">
              <PackageCheck className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              {t("Tracked in your order history")}
            </li>
          </ul>

          {categories?.length > 0 && (
            <p className="mt-6 flex flex-wrap items-center gap-2 text-sm">
              <span className="font-medium">{t("Categories:")}</span>
              {(isElectronics ? categories.filter((c) => electronicsCategoryLabel(c)) : categories).map((item) => (
                <Link
                  href={`/shops/${shop_category}/${item}`}
                  key={item}
                  className="es-chip capitalize"
                >
                  {(isElectronics && electronicsCategoryLabel(item)) || item}
                </Link>
              ))}
            </p>
          )}
        </div>
      </div>
      {isElectronics && <ElectronicsDetails product={product} />}
    </div>
  );
};

export default SingleProduct;
