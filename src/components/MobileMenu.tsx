"use client";

import Logo from "@/assets/Logo";
import { STOREFRONT_SHOPS } from "@/lib/storefront";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import React, { useEffect } from "react";
import { ToggleTheme } from "./ToggleTheme";

type MobileMenuProps = {
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const pageLinks = [
  { title: "All shops", url: "/shops" },
  { title: "Offers", url: "/offers" },
  { title: "Contact", url: "/contact" },
  { title: "My account", url: "/profile" },
  { title: "My orders", url: "/profile/orders" },
  { title: "Wishlist", url: "/profile/wishlists" },
  { title: "Checkout", url: "/checkout" },
];

const MobileMenu = ({ isOpen, setIsOpen }: MobileMenuProps) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, setIsOpen]);

  const close = () => setIsOpen(false);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="mobile-menu fixed inset-0 z-[99]"
          role="dialog"
          aria-modal="true"
          aria-label="Main menu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="absolute inset-0 bg-ink/50" onClick={close} />

          <motion.nav
            className="relative flex h-full w-full max-w-[320px] flex-col overflow-y-auto bg-background shadow-card-hover"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "tween", duration: 0.2 }}
          >
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <Logo />
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-secondary"
                onClick={close}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="px-5 pt-5">
              <p className="es-eyebrow">Shop by category</p>
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {STOREFRONT_SHOPS.map((shop) => (
                  <li key={shop.slug}>
                    <Link
                      href={`/shops/${shop.slug}`}
                      onClick={close}
                      className="flex items-center gap-2 rounded-lg bg-secondary p-2 text-sm font-medium transition-colors hover:bg-border/60"
                    >
                      <Image
                        src={shop.image}
                        alt=""
                        width={32}
                        height={32}
                        className="es-product-img h-8 w-8 rounded-md object-contain p-0.5"
                      />
                      {shop.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <ul className="mt-5 border-t border-border px-2 py-2">
              {pageLinks.map((link) => (
                <li key={link.url}>
                  <Link
                    className="flex items-center justify-between rounded-lg px-3 py-3 text-sm font-medium transition-colors hover:bg-secondary"
                    href={link.url}
                    onClick={close}
                  >
                    {link.title}
                    <ChevronRight
                      className="h-4 w-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-auto flex items-center justify-between border-t border-border px-5 py-4">
              <span className="text-sm text-muted-foreground">Appearance</span>
              <ToggleTheme />
            </div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default MobileMenu;
