"use client";

import { useT } from "@/lib/i18n/client";
import {
  ELECTRONICS_BRANDS,
  ELECTRONICS_GROUPS,
  ELECTRONICS_SHOP,
  GADGETS_MENU,
  electronicsHref,
} from "@/lib/electronics";
import { cn } from "@/lib/utils";
import { ChevronDown, Smartphone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

/**
 * Header mega menu for Mobiles & Electronics (desktop, lg and up).
 * Disclosure pattern: the trigger toggles the panel; Escape, an outside click
 * or navigating closes it. Hover opens it for pointer users only.
 */
const ElectronicsMegaMenu = () => {
  const t = useT();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // True while the panel is open because the mouse is hovering it, so the
  // click that usually follows a hover does not immediately close it again.
  const openedByHover = useRef(false);
  const [lastPath, setLastPath] = useState(pathname);

  // Close when the route changes (state adjustment during render, no effect).
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    []
  );

  const hoverOpen = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (!open) openedByHover.current = true;
    setOpen(true);
  };
  const hoverClose = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    openedByHover.current = false;
    closeTimer.current = setTimeout(() => setOpen(false), 150);
  };

  const active = pathname.startsWith(electronicsHref()) || pathname.startsWith(GADGETS_MENU.href);

  return (
    <div ref={rootRef} onPointerEnter={hoverOpen} onPointerLeave={hoverClose}>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (openedByHover.current) {
            openedByHover.current = false;
            setOpen(true);
            return;
          }
          setOpen((value) => !value);
        }}
        className={cn(
          "relative flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-secondary",
          (open || active) && "bg-secondary"
        )}
        data-testid="electronics-menu-trigger"
      >
        <Smartphone className="h-4 w-4" aria-hidden="true" />
        {t(ELECTRONICS_SHOP.label)}
        <ChevronDown
          className={cn("h-4 w-4 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full z-50 max-h-[calc(100vh-10rem)] overflow-y-auto border-y border-border bg-background shadow-card-hover"
        data-testid="electronics-mega-menu"
      >
        <div className="border-b border-border">
          <div className="es-container flex items-center gap-5 py-4">
            <Link
              href={GADGETS_MENU.href}
              className="shrink-0 text-sm font-semibold text-foreground hover:underline"
            >
              {t(GADGETS_MENU.label)}
            </Link>
            <ul className="flex flex-1 flex-wrap gap-2">
              {GADGETS_MENU.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="flex items-center gap-2 rounded-full border border-border py-1.5 pl-2 pr-3 text-sm text-foreground/80 transition-colors hover:border-foreground/30 hover:text-foreground"
                  >
                    <Image src={item.icon} alt="" width={20} height={20} className="es-product-img h-5 w-5 object-contain" />
                    {t(item.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="es-container grid grid-cols-[repeat(5,minmax(0,1fr))_minmax(0,1.3fr)] gap-6 py-6">
          {ELECTRONICS_GROUPS.filter((g) => g.slug !== "mobile-accessories").map((group) => (
            <div key={group.slug}>
              <Link
                href={electronicsHref(group.slug)}
                className="text-sm font-semibold text-foreground hover:underline"
              >
                {t(group.label)}
              </Link>
              <ul className="mt-2 space-y-1">
                {group.subcategories.map((sub) => (
                  <li key={sub.slug}>
                    <Link
                      href={electronicsHref(sub.slug)}
                      className="block py-0.5 text-sm text-foreground/70 hover:text-foreground"
                    >
                      {t(sub.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {ELECTRONICS_GROUPS.filter((g) => g.slug === "mobile-accessories").map((group) => (
            <div key={group.slug}>
              <Link
                href={electronicsHref(group.slug)}
                className="text-sm font-semibold text-foreground hover:underline"
              >
                {t(group.label)}
              </Link>
              <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                {group.subcategories.map((sub) => (
                  <li key={sub.slug}>
                    <Link
                      href={electronicsHref(sub.slug)}
                      className="block py-0.5 text-sm text-foreground/70 hover:text-foreground"
                    >
                      {t(sub.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-border bg-secondary">
          <div className="es-container flex flex-wrap items-center gap-x-5 gap-y-2 py-3 text-sm">
            <span className="font-semibold">{t("Shop by brand")}</span>
            {ELECTRONICS_BRANDS.map((brand) => (
              <Link
                key={brand}
                href={`${electronicsHref()}?brand=${encodeURIComponent(brand)}`}
                className="text-foreground/75 hover:text-foreground"
              >
                {brand}
              </Link>
            ))}
            <Link
              href={electronicsHref()}
              className="ml-auto flex items-center gap-2 font-semibold hover:underline"
            >
              <Image
                src={ELECTRONICS_SHOP.image}
                alt=""
                width={28}
                height={28}
                className="rounded-md"
              />
              {t("View all mobiles & electronics")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ElectronicsMegaMenu;
