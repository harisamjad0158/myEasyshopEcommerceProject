"use client";

import { useT } from "@/lib/i18n/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppSelector } from "@/lib/hooks";
import {
  ChevronDown,
  Heart,
  LogOut,
  Package,
  ShoppingBag,
  User,
} from "lucide-react";
import Link from "next/link";
import UserAvatar from "./UserAvatar";
import { Dispatch, SetStateAction } from "react";

const profileLinks = [
  { title: "My account", url: "/profile", Icon: User },
  { title: "My orders", url: "/profile/orders", Icon: Package },
  { title: "My wishlist", url: "/profile/wishlists", Icon: Heart },
  { title: "Checkout", url: "/checkout", Icon: ShoppingBag },
];

type ProfileMenuProps = {
  setIsOpen: Dispatch<SetStateAction<boolean>>;
};

export function ProfileMenu({ setIsOpen }: ProfileMenuProps) {
  const t = useT();
  const { currentUser } = useAppSelector((state) => state.authSlice);
  const name = currentUser?.name?.split(" ")[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium transition-colors hover:bg-secondary"
          aria-label={t("Account menu")}
          data-testid="account-menu"
        >
          <UserAvatar
            src={currentUser?.avatar}
            name={currentUser?.name}
            className="h-8 w-8"
          />
          <span className="hidden max-w-[110px] truncate xl:inline">
            {name ? t("Hi, {name}", { name: t(name) }) : t("Account")}
          </span>
          <ChevronDown
            className="hidden h-4 w-4 text-muted-foreground xl:block"
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56 rounded-xl p-1.5" align="end">
        <DropdownMenuLabel className="px-2.5 text-xs font-medium text-muted-foreground">
          {currentUser?.email ?? t("Your account")}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {profileLinks.map(({ title, url, Icon }) => (
          <DropdownMenuItem key={url} asChild className="cursor-pointer gap-3 rounded-lg px-2.5 py-2">
            <Link href={url}>
              <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <span>{t(title)}</span>
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer gap-3 rounded-lg px-2.5 py-2"
          onClick={() => setIsOpen(true)}
        >
          <LogOut className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <span>{t("Sign out")}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
