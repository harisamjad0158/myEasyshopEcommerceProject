"use client";

import { useT } from "@/lib/i18n/client";
import {
  addToCart,
  handleColorChange,
  handleSizeChange,
} from "@/lib/features/cart/cartSlice";
import { useAppSelector } from "@/lib/hooks";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";
import { useDispatch } from "react-redux";

type ElectronicsVariantsProps = {
  productId: string;
  colors?: string[];
  storage?: string[];
};

/**
 * Colour and storage choice for electronics, as radio groups (keyboard:
 * arrow keys move within a group). Writes the same cart selection state the
 * existing clothing variants use.
 */
const ElectronicsVariants = ({ productId, colors = [], storage = [] }: ElectronicsVariantsProps) => {
  const t = useT();
  const isClient = useIsClient();
  const dispatch = useDispatch();
  const { cartItems, selectedColor, selectedSize } = useAppSelector((s) => s.cartSlice);
  const cartItem = cartItems.find((item) => item._id === productId);

  const currentColor = isClient ? cartItem?.selectedColor ?? selectedColor : undefined;
  const currentStorage = isClient ? cartItem?.selectedSize ?? selectedSize : undefined;

  const choose = (kind: "color" | "storage", value: string) => {
    dispatch(kind === "color" ? handleColorChange(value) : handleSizeChange(value));
    if (cartItem) dispatch(addToCart(cartItem));
  };

  const group = (kind: "color" | "storage", legend: string, values: string[], current?: string) =>
    values.length > 0 && (
      <fieldset>
        <legend className="mb-2 text-sm font-medium">
          {legend}
          {current && values.includes(current) ? (
            <span className="font-normal text-muted-foreground">: {current}</span>
          ) : (
            <span className="font-normal text-muted-foreground"> {t("(choose one)")}</span>
          )}
        </legend>
        <div className="flex flex-wrap gap-2">
          {values.map((value) => {
            const checked = current === value;
            return (
              <label
                key={value}
                className={cn(
                  "cursor-pointer rounded-lg border px-3 py-1.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-ring",
                  checked
                    ? "border-foreground bg-foreground text-background"
                    : "border-border hover:border-foreground/40"
                )}
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={`${productId}-${kind}`}
                  value={value}
                  checked={checked}
                  onChange={() => choose(kind, value)}
                />
                {value}
              </label>
            );
          })}
        </div>
      </fieldset>
    );

  return (
    <div className="mt-6 space-y-4" data-testid="electronics-variants">
      {group("storage", "Storage", storage, currentStorage)}
      {group("color", "Colour", colors, currentColor)}
    </div>
  );
};

export default ElectronicsVariants;
