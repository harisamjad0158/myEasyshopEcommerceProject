"use client";

import { useT } from "@/lib/i18n/client";
import Logo from "@/assets/Logo";
import { MENU_SHOPS } from "@/lib/storefront";
import { ELECTRONICS_GROUPS, ELECTRONICS_SHOP, GADGETS_MENU, electronicsHref } from "@/lib/electronics";
import { AnimatePresence, m } from "framer-motion";
import { ChevronDown, ChevronRight, Smartphone, X } from "lucide-react";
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
  const t = useT();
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
        <m.div
          className="mobile-menu fixed inset-0 z-[99]"
          role="dialog"
          aria-modal="true"
          aria-label={t("Main menu")}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="absolute inset-0 bg-ink/50" onClick={close} />

          <m.nav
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
                aria-label={t("Close menu")}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="px-5 pt-5">
              <p className="es-eyebrow">{t(ELECTRONICS_SHOP.label)}</p>
              <Link
                href={electronicsHref()}
                onClick={close}
                className="mt-3 flex items-center gap-2 rounded-lg bg-brand-soft p-2 text-sm font-semibold"
              >
                <Smartphone className="h-5 w-5" aria-hidden="true" />
                {t("All mobiles & electronics")}
              </Link>
              <ul className="mt-2 space-y-1" data-testid="mobile-electronics-menu">
                {ELECTRONICS_GROUPS.map((group) => (
                  <li key={group.slug}>
                    <details className="group rounded-lg">
                      <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-2 py-2 text-sm font-medium hover:bg-secondary [&::-webkit-details-marker]:hidden">
                        {t(group.label)}
                        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                      </summary>
                      <ul className="mb-1 ml-3 border-l border-border pl-2">
                        <li>
                          <Link
                            href={electronicsHref(group.slug)}
                            onClick={close}
                            className="block rounded-md px-2 py-1.5 text-sm font-medium hover:bg-secondary"
                          >
                            {t("All")} {t(group.label)}
                          </Link>
                        </li>
                        {group.subcategories.map((sub) => (
                          <li key={sub.slug}>
                            <Link
                              href={electronicsHref(sub.slug)}
                              onClick={close}
                              className="block rounded-md px-2 py-1.5 text-sm text-foreground/75 hover:bg-secondary"
                            >
                              {t(sub.label)}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ))}
                <li>
                  <details className="group rounded-lg">
                    <summary className="flex cursor-pointer list-none items-center justify-between rounded-lg px-2 py-2 text-sm font-medium hover:bg-secondary [&::-webkit-details-marker]:hidden">
                      {t(GADGETS_MENU.label)}
                      <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <ul className="mb-1 ml-3 border-l border-border pl-2">
                      {[{ label: "All Gadgets", href: GADGETS_MENU.href }, ...GADGETS_MENU.items].map((item) => (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={close}
                            className="block rounded-md px-2 py-1.5 text-sm text-foreground/75 hover:bg-secondary"
                          >
                            {t(item.label)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              </ul>
            </div>

            <div className="px-5 pt-5">
              <p className="es-eyebrow">{t("Shop by category")}</p>
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {MENU_SHOPS.map((shop) => (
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
                      {t(shop.label)}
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
                    {t(link.title)}
                    <ChevronRight
                      className="h-4 w-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-auto flex items-center justify-between border-t border-border px-5 py-4">
              <span className="text-sm text-muted-foreground">{t("Appearance")}</span>
              <ToggleTheme />
            </div>
          </m.nav>
        </m.div>
      )}
    </AnimatePresence>
  );
};

export default MobileMenu;
