"use client";

import { useT } from "@/lib/i18n/client";
import { authenticated, removeCookies } from "@/app/actions";
import Logo from "@/assets/Logo";
import { setAuthenticated } from "@/lib/features/auth/authSlice";
import { handleCartOpen } from "@/lib/features/cart/cartSlice";
import { useAppSelector } from "@/lib/hooks";
import { MENU_SHOPS, formatPrice } from "@/lib/storefront";
import { cn, totalPrice } from "@/lib/utils";
import { ChevronDown, Heart, LayoutGrid, Menu, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useIsClient } from "@/lib/use-is-client";
import { useDispatch } from "react-redux";
import ElectronicsMegaMenu from "./electronics/ElectronicsMegaMenu";
import MobileMenu from "./MobileMenu";
import Modal from "./Modal";
import { ProfileMenu } from "./ProfileMenu";
import SearchBar from "./SearchBar";
import LanguageToggle from "./LanguageToggle";
import { ToggleTheme } from "./ToggleTheme";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";

/** Shops shown directly in the category row; the others are under "More". */
const ROW_SHOPS_LG = 5;
const ROW_SHOPS_XL = 8;

const utilityLinks = [
  { title: "Offers", url: "/offers" },
  { title: "Contact", url: "/contact" },
];

const Navbar = () => {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [isConfirm, setIsConfirm] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const isClient = useIsClient();

  // from redux
  const { isAuthenticated } = useAppSelector((state) => state.authSlice);
  const { cartItems, wishlists } = useAppSelector((state) => state.cartSlice);
  const dispatch = useDispatch();

  useEffect(() => {
    const authentication = async () => {
      try {
        const res = await authenticated();
        dispatch(setAuthenticated(res));
      } catch (error) {
        console.log(error);
      }
    };

    authentication();
    return () => {};
  }, [dispatch, isAuthenticated]);

  const handleLogout = async () => {
    try {
      await removeCookies();
      setIsConfirm(false);
      dispatch(setAuthenticated(false));
      router.push("/login");
    } catch (error) {
      console.log(error);
    }
  };

  const cartCount = isClient ? cartItems.length : 0;
  const wishlistCount = isClient ? wishlists.length : 0;
  const cartTotal = isClient ? totalPrice(cartItems) : 0;

  return (
    <>
      <header className="sticky top-0 z-40 bg-background/95 shadow-header backdrop-blur supports-[backdrop-filter]:bg-background/85">
        {/* Utility strip */}
        <div className="hidden border-b border-border bg-secondary lg:block">
          <div className="es-container flex h-9 items-center justify-between text-xs text-foreground/80">
            <p>{t("Cash on delivery available on every order")}</p>
            <ul className="flex items-center gap-5">
              {utilityLinks.map((link) => (
                <li key={link.url}>
                  <Link
                    href={link.url}
                    className="transition-colors hover:text-foreground"
                  >
                    {t(link.title)}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/profile/orders"
                  className="transition-colors hover:text-foreground"
                >
                  {t("Track orders")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Main row */}
        <div className="es-container flex h-16 items-center gap-3 md:h-[72px] lg:gap-6">
          <button
            type="button"
            className="-ml-2 hidden h-10 w-10 items-center justify-center rounded-lg hover:bg-secondary md:flex lg:hidden"
            aria-label={t("Open menu")}
            aria-expanded={isMobileOpen}
            onClick={() => setIsMobileOpen(!isMobileOpen)}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <Logo />

          <div className="hidden min-w-0 flex-1 md:block md:max-w-xl lg:mx-auto">
            <SearchBar />
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-2 md:ml-0">
            <LanguageToggle />
            <div className="hidden lg:block">
              <ToggleTheme />
            </div>

            {isAuthenticated ? (
              <ProfileMenu setIsOpen={setIsConfirm} />
            ) : (
              <Link
                href="/login"
                className="hidden items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors hover:bg-secondary md:flex"
              >
                <User className="h-5 w-5" aria-hidden="true" />
                <span className="hidden xl:inline">{t("Sign in")}</span>
                <span className="sr-only xl:hidden">{t("Sign in")}</span>
              </Link>
            )}

            <Link
              href="/profile/wishlists"
              className="relative hidden h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-secondary md:flex"
              aria-label={t("Wishlist, {wishlistCount} items", { wishlistCount: wishlistCount })}
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
              {wishlistCount > 0 && (
                <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => dispatch(handleCartOpen())}
              className="relative flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-secondary"
              aria-label={t("Open cart, {cartCount} items", { cartCount: cartCount })}
              data-testid="header-cart"
            >
              <span className="relative">
                <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                <span
                  key={cartCount}
                  className={cn(
                    "absolute -right-2 -top-2 flex animate-in zoom-in-50 h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground",
                    cartCount === 0 && "bg-secondary text-muted-foreground"
                  )}
                >
                  {cartCount}
                </span>
              </span>
              <span className="hidden text-left leading-tight lg:block">
                <span className="block text-[11px] text-muted-foreground">
                  {t("Cart")}
                </span>
                <span className="block text-sm font-semibold">
                  {formatPrice(cartTotal)}
                </span>
              </span>
            </button>
          </div>
        </div>

        {/* Category row */}
        <nav
          aria-label={t("Shop categories")}
          className="relative hidden border-t border-border lg:block"
        >
          <div className="es-container flex h-12 items-center gap-1">
            <Link
              href="/shops"
              className={cn(
                "mr-3 flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-[#F0B800]"
              )}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              {t("All shops")}
            </Link>
            <ElectronicsMegaMenu />
            <ul className="flex items-center gap-1">
              {MENU_SHOPS.slice(0, ROW_SHOPS_XL).map((shop, index) => {
                const active = pathname.startsWith(`/shops/${shop.slug}`);
                return (
                  <li key={shop.slug} className={index >= ROW_SHOPS_LG ? "hidden xl:block" : undefined}>
                    <Link
                      href={`/shops/${shop.slug}`}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative block whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground",
                        active &&
                          "text-foreground after:absolute after:inset-x-3 after:-bottom-[5px] after:h-0.5 after:rounded-full after:bg-primary"
                      )}
                    >
                      {t(shop.label)}
                    </Link>
                  </li>
                );
              })}
              <li>
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger className="flex items-center gap-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground">
                    {t("More")}
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="z-[60] min-w-44">
                    {MENU_SHOPS.slice(ROW_SHOPS_LG).map((shop, index) => (
                      <DropdownMenuItem
                        key={shop.slug}
                        asChild
                        className={index < ROW_SHOPS_XL - ROW_SHOPS_LG ? "xl:hidden" : undefined}
                      >
                        <Link href={`/shops/${shop.slug}`}>{t(shop.label)}</Link>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            </ul>
          </div>
        </nav>

        {/* Mobile search row */}
        <div className="es-container pb-3 md:hidden">
          <SearchBar />
        </div>
      </header>

      <MobileMenu isOpen={isMobileOpen} setIsOpen={setIsMobileOpen} />

      {/* logout confirmation */}
      <Modal isOpen={isConfirm} setIsOpen={setIsConfirm} className="h-fit w-fit">
        <div className="flex max-w-sm flex-col items-center gap-2 p-6 text-center">
          <h2 className="text-lg font-semibold">{t("Sign out of EasyShop?")}</h2>
          <p className="text-sm text-muted-foreground">
            {t("Your cart stays saved on this device.")}
          </p>
          <div className="mt-3 flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsConfirm(false)}
            >
              {t("Cancel")}
            </Button>
            <Button type="button" variant="dark" onClick={handleLogout}>
              {t("Sign out")}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default Navbar;
