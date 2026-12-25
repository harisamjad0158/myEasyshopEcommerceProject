"use client";

import { useT } from "@/lib/i18n/client";
import { handleCartOpen } from "@/lib/features/cart/cartSlice";
import { toggleProfileNav } from "@/lib/features/sidebar/sidebarSlice";
import { useAppSelector } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { House, LayoutGrid, Menu, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useIsClient } from "@/lib/use-is-client";
import { useDispatch } from "react-redux";
import MobileMenu from "./MobileMenu";
import MobileProfileNav from "./MobileProfileNav";

const itemClass =
  "flex w-full flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium text-foreground/70 transition-colors hover:text-foreground";

const MobileBottomMenu = () => {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const { cartItems } = useAppSelector((state) => state.cartSlice);
  const { isAuthenticated } = useAppSelector((state) => state.authSlice);

  const isClient = useIsClient();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleProfile = () => {
    if (isAuthenticated) {
      dispatch(toggleProfileNav());
    } else {
      router.push("/login");
    }
  };

  const active = (path: string) =>
    path === "/" ? pathname === "/" : pathname.startsWith(path);

  return (
    <>
      <nav
        aria-label={t("Mobile navigation")}
        className="fixed bottom-0 left-0 z-30 w-full border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <ul className="grid grid-cols-5">
          <li>
            <button
              type="button"
              className={itemClass}
              aria-label={t("Open menu")}
              aria-expanded={isMobileOpen}
              onClick={() => setIsMobileOpen(!isMobileOpen)}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
              {t("Menu")}
            </button>
          </li>
          <li>
            <Link
              href="/"
              className={cn(itemClass, active("/") && "text-foreground")}
              aria-current={active("/") ? "page" : undefined}
            >
              <House className="h-5 w-5" aria-hidden="true" />
              {t("Home")}
            </Link>
          </li>
          <li>
            <Link
              href="/shops"
              className={cn(itemClass, active("/shops") && "text-foreground")}
              aria-current={active("/shops") ? "page" : undefined}
            >
              <LayoutGrid className="h-5 w-5" aria-hidden="true" />
              {t("Shops")}
            </Link>
          </li>
          <li>
            <button
              type="button"
              className={cn(itemClass, "relative")}
              aria-label={t("Open cart, {v} items", { v: isClient ? cartItems.length : 0 })}
              onClick={() => dispatch(handleCartOpen())}
            >
              <span className="relative">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                {isClient && cartItems.length > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {cartItems.length}
                  </span>
                )}
              </span>
              {t("Cart")}
            </button>
          </li>
          <li>
            <button
              type="button"
              className={itemClass}
              aria-label={isAuthenticated ? t("Account menu") : t("Sign in")}
              onClick={handleProfile}
            >
              <User className="h-5 w-5" aria-hidden="true" />
              {isAuthenticated ? t("Account") : t("Sign in")}
            </button>
          </li>
        </ul>
      </nav>

      <MobileMenu isOpen={isMobileOpen} setIsOpen={setIsMobileOpen} />

      <MobileProfileNav />
    </>
  );
};

export default MobileBottomMenu;
