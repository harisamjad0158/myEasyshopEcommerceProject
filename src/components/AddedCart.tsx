"use client";

import { useT } from "@/lib/i18n/client";
import colors from "@/data/colors.json";
import {
  decrementAmount,
  handleCartOpen,
  incrementAmount,
  removeFromCart,
} from "@/lib/features/cart/cartSlice";
import { useAppSelector } from "@/lib/hooks";
import { formatPrice } from "@/lib/storefront";
import { totalPrice } from "@/lib/utils";
import { AnimatePresence, m } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useIsClient } from "@/lib/use-is-client";
import { useDispatch } from "react-redux";
import { Button } from "./ui/button";

/** Slide-over cart drawer, opened from the header / mobile bar. */
const AddedCart = () => {
  const t = useT();
  const isClient = useIsClient();
  const { cartItems, isCartOpen } = useAppSelector((state) => state.cartSlice);
  const { isAuthenticated } = useAppSelector((state) => state.authSlice);
  const dispatch = useDispatch();
  const router = useRouter();
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = () => dispatch(handleCartOpen());

  useEffect(() => {
    if (!isCartOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dispatch(handleCartOpen());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isCartOpen, dispatch]);

  const reversedItems = [...cartItems].reverse();
  const itemCount = cartItems.reduce((n, i) => n + (i.amount || 1), 0);

  const handleCheckoutClick = async (e: React.MouseEvent) => {
    e.preventDefault();

    if (isAuthenticated) {
      router.push("/checkout");
      dispatch(handleCartOpen());
    } else {
      router.push(`/login?redirect=${encodeURIComponent("/checkout")}`);
      dispatch(handleCartOpen());
    }
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <m.div
          className="card-sidebar fixed inset-0 z-50 flex justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="absolute inset-0 bg-ink/50" onClick={close} />

          <m.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            className="relative flex h-full w-full flex-col bg-background shadow-card-hover sm:max-w-[420px]"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.2 }}
            data-testid="cart-drawer"
          >
            {/* header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 id="cart-title" className="text-lg font-semibold">
                {t("Your cart")}{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  ({isClient ? itemCount : 0} {itemCount === 1 ? t("item") : t("items")})
                </span>
              </h2>
              <button
                ref={closeRef}
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-secondary"
                onClick={close}
                aria-label={t("Close cart")}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* items */}
            <div className="flex-1 overflow-y-auto">
              {isClient && cartItems.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center px-8 text-center" data-testid="cart-empty">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
                    <ShoppingBag className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <p className="mt-4 text-lg font-semibold">{t("Your cart is empty")}</p>
                  <p className="mt-1 text-sm text-foreground/70">
                    {t("Browse our shops and add something you like.")}
                  </p>
                  <Button asChild className="mt-6">
                    <Link href="/shops" onClick={close}>
                      {t("Start shopping")}
                    </Link>
                  </Button>
                </div>
              ) : (
                <ul className="divide-y divide-border px-5">
                  {isClient &&
                    reversedItems.map((c) => {
                      const colorImg = colors.find(
                        (col) =>
                          col.title.toLowerCase() === c.selectedColor?.toLowerCase()
                      );
                      return (
                        <li key={c._id} className="flex gap-4 py-4" data-testid="cart-item">
                          <Link
                            href={`/products/${c._id}`}
                            onClick={close}
                            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg bg-secondary"
                          >
                            <Image
                              src={c.image?.[0] || "/icons/box.png"}
                              width={72}
                              height={72}
                              alt={t(c.title)}
                              className="es-product-img h-16 w-16 object-contain"
                            />
                          </Link>
                          <div className="flex min-w-0 flex-1 flex-col">
                            <div className="flex items-start justify-between gap-2">
                              <Link
                                href={`/products/${c._id}`}
                                onClick={close}
                                className="line-clamp-2 text-sm font-medium hover:underline"
                              >
                                {t(c.title)}
                              </Link>
                              <button
                                type="button"
                                className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                                onClick={() => dispatch(removeFromCart(c._id))}
                                aria-label={t("Remove {title} from cart", { title: t(c.title) })}
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              {formatPrice(c.price)}
                              {c.unit_of_measure ? ` / ${c.unit_of_measure}` : ""}
                            </p>
                            {(c?.selectedColor || c?.selectedSize) && (
                              <p className="mt-1 flex items-center gap-3 text-xs text-foreground/70">
                                {c.selectedSize && (
                                  <span>
                                    {c.shop_category === "mobile-electronics" ? t("Storage") : t("Size")}: {c.selectedSize}
                                  </span>
                                )}
                                {c.selectedColor && (
                                  <span className="flex items-center gap-1">
                                    {t("Colour:")}
                                    {colorImg?.img ? (
                                      <Image
                                        src={colorImg.img}
                                        alt={t(colorImg.title)}
                                        width={14}
                                        height={14}
                                        className="rounded-full border"
                                      />
                                    ) : (
                                      c.selectedColor
                                    )}
                                  </span>
                                )}
                              </p>
                            )}
                            <div className="mt-auto flex items-center justify-between pt-2">
                              <div
                                className="flex h-8 items-center rounded-md border border-input"
                                role="group"
                                aria-label={t("Quantity of {title}", { title: t(c.title) })}
                              >
                                <button
                                  type="button"
                                  className="flex h-full w-8 items-center justify-center hover:bg-secondary"
                                  onClick={() => dispatch(decrementAmount(c._id))}
                                  aria-label={t("Decrease quantity")}
                                >
                                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <span className="w-8 text-center text-sm font-semibold tabular-nums">
                                  {c.amount || 1}
                                </span>
                                <button
                                  type="button"
                                  className="flex h-full w-8 items-center justify-center hover:bg-secondary"
                                  onClick={() => dispatch(incrementAmount(c._id))}
                                  aria-label={t("Increase quantity")}
                                >
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                              <p className="text-sm font-semibold">
                                {formatPrice(Number(c.price) * (c?.amount || 1))}
                              </p>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                </ul>
              )}
            </div>

            {/* footer */}
            {isClient && cartItems.length > 0 && (
              <div className="border-t border-border bg-secondary px-5 py-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-foreground/70">{t("Subtotal")}</span>
                  <span className="text-lg font-semibold" data-testid="cart-subtotal">
                    {formatPrice(totalPrice(cartItems))}
                  </span>
                </div>
                <p className="mt-1 text-xs text-foreground/70">
                  {t("Shipping and tax are calculated at checkout.")}
                </p>
                <Button className="mt-4 h-12 w-full text-base" onClick={handleCheckoutClick}>
                  {isAuthenticated ? t("Checkout") : t("Sign in to checkout")}
                </Button>
                <button
                  type="button"
                  onClick={close}
                  className="mt-2 w-full py-2 text-sm font-medium text-foreground/80 hover:text-foreground"
                >
                  {t("Continue shopping")}
                </button>
              </div>
            )}
          </m.aside>
        </m.div>
      )}
    </AnimatePresence>
  );
};

export default AddedCart;
