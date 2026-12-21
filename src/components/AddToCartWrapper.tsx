"use client";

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
import { useEffect, useState } from "react";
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
  const router = useRouter();
  const [addedItem, setAddedItem] = useState<undefined | CartItem>();
  const [disableBtn, setDisableBtn] = useState(true);
  const { cartItems, countValue, selectedColor, selectedSize } = useAppSelector(
    (state) => state.cartSlice
  );
  const dispatch = useDispatch();

  useEffect(() => {
    setAddedItem(cartItems.find((item) => item._id === product._id));
    dispatch(handleCountValue("none"));
    return () => {};
  }, [product._id, cartItems, dispatch]);

  // handle add to cart button
  const handleAddToCart = (withCounter: boolean) => {
    if (product.shop_category === "clothing") {
      // checking color and size is selected or not
      if (selectedColor && selectedSize) {
        // checking btn is with counter or not
        if (withCounter) {
          addedItem
            ? dispatch(removeFromCart(product._id))
            : dispatch(
                addToCart({
                  ...product,
                  selectedColor,
                  selectedSize,
                  amount: countValue,
                })
              );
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
      // if shop category is not clothing
      if (withCounter) {
        addedItem
          ? dispatch(removeFromCart(product._id))
          : dispatch(
              addToCart({
                ...product,
                amount: countValue,
              })
            );
      } else {
        dispatch(
          addToCart({
            ...product,
            selectedColor,
            selectedSize,
            amount: 1,
          })
        );
      }
    }
  };

  // disable the btn when no color or size is selected
  useEffect(() => {
    if (product?.shop_category === "clothing") {
      if (selectedColor && selectedSize) {
        setDisableBtn(false);
      } else {
        setDisableBtn(true);
      }
    } else {
      setDisableBtn(false);
    }
  }, [selectedColor, selectedSize, product.shop_category]);

  // counter component (shown once the product is in the cart)
  const counter = (
    <div
      className="relative z-10 flex h-10 w-full items-center overflow-hidden rounded-lg border border-input bg-background sm:w-auto"
      role="group"
      aria-label={`Quantity of ${product.title} in cart`}
    >
      <button
        type="button"
        className="flex h-full w-10 items-center justify-center text-foreground transition-colors hover:bg-secondary"
        aria-label="Decrease quantity"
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
        aria-label="Increase quantity"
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
        <span>{addedItem ? "Added to cart" : "Add to cart"}</span>
      </Button>
    );
  }

  // Product cards (style-1 … style-4 share one consistent design).
  if (addedItem) return counter;

  const needsOptions = product.shop_category === "clothing" && disableBtn;
  return (
    <Button
      className="relative z-10 h-10 w-full"
      variant={btnStyle === "style-1" ? "default" : "outline"}
      type="button"
      onClick={() => handleAddToCart(false)}
      aria-label={
        needsOptions
          ? `Choose options for ${product.title}`
          : `Add ${product.title} to cart`
      }
      data-testid="card-add-to-cart"
    >
      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
      <span>{needsOptions ? "Choose options" : "Add to cart"}</span>
    </Button>
  );
};

export default AddToCartBtnWrapper;
