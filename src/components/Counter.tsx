"use client";

import { useT } from "@/lib/i18n/client";
import {
  CartItem,
  decrementAmount,
  handleCountValue,
  incrementAmount,
} from "@/lib/features/cart/cartSlice";
import { useAppSelector } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { useDispatch } from "react-redux";
import { Minus, Plus } from "lucide-react";

type CounterProps = {
  product: CartItem;
  quantity: number;
  className?: string;
};

const Counter = ({ className, quantity, product }: CounterProps) => {
  const t = useT();
  const { cartItems, countValue } = useAppSelector((state) => state.cartSlice);
  const dispatch = useDispatch();

  const addedItem = cartItems.find((item) => item._id === product._id);

  const handleCount = (num: number) => {
    if (addedItem) {
      if (num === 1) {
        dispatch(incrementAmount(product._id));
      } else {
        dispatch(decrementAmount(product._id));
      }
    }
    dispatch(handleCountValue(num === 1 ? "increment" : "decrement"));
  };

  const value = addedItem?.amount || countValue;
  return (
    <div
      className={cn(
        "flex h-12 items-center overflow-hidden rounded-lg border border-input bg-background",
        className
      )}
      role="group"
      aria-labelledby="qty-label"
    >
      <button
        type="button"
        className="flex h-full w-11 items-center justify-center transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
        aria-label={t("Decrease quantity")}
        disabled={addedItem?.amount ? addedItem?.amount <= 1 : countValue <= 1}
        onClick={() => handleCount(-1)}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </button>
      <output
        className="w-12 text-center text-base font-semibold tabular-nums"
        aria-live="polite"
        data-testid="pdp-quantity"
      >
        {value}
      </output>
      <button
        type="button"
        className="flex h-full w-11 items-center justify-center transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40"
        aria-label={t("Increase quantity")}
        disabled={
          quantity && addedItem?.amount
            ? addedItem?.amount >= quantity
            : countValue >= quantity
        }
        onClick={() => handleCount(1)}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
};

export default Counter;
