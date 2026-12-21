"use client";

import { toggleToWishlists } from "@/lib/features/cart/cartSlice";
import { useAppSelector } from "@/lib/hooks";
import { formatPrice, shopLabel } from "@/lib/storefront";
import { cn } from "@/lib/utils";
import { Heart, ImageOff } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useIsClient } from "@/lib/use-is-client";
import { useDispatch } from "react-redux";
import AddToCartBtnWrapper from "../AddToCartWrapper";

type StoreProductCardProps = {
  product: AllProduct;
  /** "portrait" for book covers, "square" for everything else. */
  ratio?: "square" | "portrait";
  ctaStyle?: "style-1" | "style-2";
  className?: string;
};

/**
 * Single product card used across the storefront (home, shops, related,
 * offers). Shows only values present in the product document.
 */
const StoreProductCard = ({
  product,
  ratio = "square",
  ctaStyle = "style-2",
  className,
}: StoreProductCardProps) => {
  const {
    _id,
    title,
    image,
    price,
    oldPrice,
    unit_of_measure,
    shop_category,
  } = product;
  const dispatch = useDispatch();
  const { wishlists } = useAppSelector((state) => state.cartSlice);
  const [imgError, setImgError] = useState(false);
  const isClient = useIsClient();

  const inWishlist = isClient && wishlists.some((w) => w._id === _id);
  const src = Array.isArray(image) ? image[0] : undefined;
  const hasOldPrice =
    typeof oldPrice === "number" && Number(oldPrice) > Number(price);
  const href = `/products/${_id}`;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow duration-200 hover:shadow-card-hover",
        className
      )}
      data-testid="product-card"
    >
      <div
        className={cn(
          "relative overflow-hidden bg-secondary",
          ratio === "portrait" ? "aspect-[3/4]" : "aspect-square"
        )}
      >
        <Link href={href} tabIndex={-1} aria-hidden="true" className="block h-full w-full">
          {src && !imgError ? (
            <Image
              src={src}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              alt=""
              className="es-product-img object-contain p-5 transition-transform duration-300 group-hover:scale-[1.04]"
              onError={() => setImgError(true)}
            />
          ) : (
            <span className="flex h-full w-full flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
              <ImageOff className="h-6 w-6" aria-hidden="true" />
              Image unavailable
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => dispatch(toggleToWishlists(product))}
          aria-pressed={inWishlist}
          aria-label={
            inWishlist
              ? `Remove ${title} from wishlist`
              : `Save ${title} to wishlist`
          }
          className="absolute right-2.5 top-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background/90 text-foreground shadow-card transition-colors hover:bg-background"
        >
          <Heart
            className={cn("h-4 w-4", inWishlist && "fill-primary text-brand-strong")}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3 sm:p-4">
        <p className="text-xs font-medium text-muted-foreground">
          {shopLabel(shop_category)}
        </p>
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-5 text-foreground">
          <Link
            href={href}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:underline"
          >
            {title}
          </Link>
        </h3>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-1">
          <span className="text-base font-semibold text-foreground">
            {formatPrice(price)}
          </span>
          {hasOldPrice && (
            <del className="text-xs text-muted-foreground">
              <span className="sr-only">Was </span>
              {formatPrice(oldPrice)}
            </del>
          )}
          {unit_of_measure && (
            <span className="text-xs text-muted-foreground">/ {unit_of_measure}</span>
          )}
        </p>
        <div className="relative z-10 mt-2">
          <AddToCartBtnWrapper
            btnStyle={ctaStyle}
            product={{
              _id,
              title,
              description: "",
              image,
              price,
              oldPrice,
              categories: [],
              rating: 0,
              amount: 1,
              unit_of_measure,
              shop_category,
            }}
          />
        </div>
      </div>
    </article>
  );
};

export default StoreProductCard;
