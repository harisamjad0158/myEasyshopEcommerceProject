"use client";

import { useT } from "@/lib/i18n/client";
import {
  CartItem,
  addToCart,
  decrementAmount,
  handleCountValue,
  incrementAmount,
  removeFromCart,
} from "@/lib/features/cart/cartSlice";
import { useAppSelector } from "@/lib/hooks";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useIsClient } from "@/lib/use-is-client";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useDispatch } from "react-redux";
import { Button } from "./ui/button";

type AddToCartWrapperProps = {
  product: AllProduct;
  btnStyle?: "style-1" | "style-2" | "style-3" | "style-4" | "withoutCounter";
};

const AddToCartBtnWrapper = ({
  product,
  btnStyle = "style-1",
}: AddToCartWrapperProps) => {
  const t = useT();
  const router = useRouter();
  const isClient = useIsClient();
  const { cartItems, countValue, selectedColor, selectedSize } = useAppSelector(
    (state) => state.cartSlice
  );
  const dispatch = useDispatch();
  // Cart contents come from localStorage, so they are only read after hydration.
  const addedItem: CartItem | undefined = isClient
    ? cartItems.find((item) => item._id === product._id)
    : undefined;

  useEffect(() => {
    dispatch(handleCountValue("none"));
  }, [product._id, cartItems, dispatch]);

  // Colour and size (storage for electronics) are required only when the
  // product lists them, and a selection only counts when it is one of this
  // product's own options. Products without options are added directly.
  const variantSource = product as { colors?: string[]; sizes?: string[] };
  const colorOptions = variantSource.colors ?? [];
  const sizeOptions = variantSource.sizes ?? [];
  const requiresVariants = colorOptions.length > 0 || sizeOptions.length > 0;
  const variantsReady =
    (colorOptions.length === 0 ||
      (selectedColor !== undefined &&
        colorOptions.some((c) => c.toLowerCase() === selectedColor.toLowerCase()))) &&
    (sizeOptions.length === 0 ||
      (selectedSize !== undefined && sizeOptions.includes(selectedSize)));

  // handle add to cart button
  const handleAddToCart = (withCounter: boolean) => {
    if (requiresVariants) {
      // checking the required variants are selected or not
      if (variantsReady) {
        // checking btn is with counter or not
        if (withCounter) {
          if (addedItem) {
            dispatch(removeFromCart(product._id));
          } else {
            dispatch(
              addToCart({
                ...product,
                selectedColor,
                selectedSize,
                amount: countValue,
              })
            );
          }
        } else {
          dispatch(
            addToCart({
              ...product,
              selectedColor,
              selectedSize,
              amount: countValue,
            })
          );
        }
      } else {
        // when color and size is not selected redirect to the product page
        router.push(`/products/${product._id}`);
      }
    } else {
      // product without colour or size options
      if (withCounter) {
        if (addedItem) {
          dispatch(removeFromCart(product._id));
        } else {
          dispatch(
            addToCart({
              ...product,
              amount: countValue,
            })
          );
        }
      } else {
        dispatch(
          addToCart({
            ...product,
            amount: 1,
          })
        );
      }
    }
  };

  // disable the btn when no color or size is selected
  const disableBtn = requiresVariants && !variantsReady;

  // counter component (shown once the product is in the cart)
  const counter = (
    <div
      className="relative z-10 flex h-10 w-full items-center overflow-hidden rounded-lg border border-input bg-background sm:w-auto"
      role="group"
      aria-label={t("Quantity of {title} in cart", { title: t(product.title) })}
    >
      <button
        type="button"
        className="flex h-full w-10 items-center justify-center text-foreground transition-colors hover:bg-secondary"
        aria-label={t("Decrease quantity")}
        onClick={() => dispatch(decrementAmount(product._id))}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <span
        className="min-w-8 flex-1 text-center text-sm font-semibold tabular-nums"
        aria-live="polite"
      >
        {addedItem?.amount}
      </span>
      <button
        type="button"
        className="flex h-full w-10 items-center justify-center text-foreground transition-colors hover:bg-secondary"
        aria-label={t("Increase quantity")}
        onClick={() => dispatch(incrementAmount(product._id))}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );

  // Product details page: large primary button.
  if (btnStyle === "withoutCounter") {
    return (
      <Button
        className="h-12 flex-1 px-6 text-base sm:flex-none"
        type="button"
        onClick={() => handleAddToCart(true)}
        disabled={disableBtn}
        data-testid="pdp-add-to-cart"
      >
        {addedItem ? (
          <Check className="h-5 w-5" aria-hidden="true" />
        ) : (
          <ShoppingBag className="h-5 w-5" aria-hidden="true" />
        )}
        <span>{addedItem ? t("Added to cart") : t("Add to cart")}</span>
      </Button>
    );
  }

  // Product cards (style-1 … style-4 share one consistent design).
  if (addedItem) return counter;

  const needsOptions = requiresVariants && disableBtn;
  return (
    <Button
      className="relative z-10 h-10 w-full px-2 sm:px-5"
      variant={btnStyle === "style-1" ? "default" : "outline"}
      type="button"
      onClick={() => handleAddToCart(false)}
      aria-label={
        needsOptions
          ? t("Choose options for {title}", { title: t(product.title) })
          : t("Add {title} to cart", { title: t(product.title) })
      }
      data-testid="card-add-to-cart"
    >
      <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{needsOptions ? t("Choose options") : t("Add to cart")}</span>
    </Button>
  );
};

export default AddToCartBtnWrapper;
