"use client";

import { useT } from "@/lib/i18n/client";
import { CONTACT_COUNTRY, CONTACT_NAME, CONTACT_PHONE, CONTACT_PHONE_HREF, whatsAppHref } from "@/lib/contact";
import Logo from "@/assets/Logo";
import { ELECTRONICS_SHOP } from "@/lib/electronics";
import { MENU_SHOPS } from "@/lib/storefront";
import { PackageCheck, ShieldCheck, Wallet } from "lucide-react";
import Link from "next/link";

const accountLinks = [
  { title: "Sign in", url: "/login" },
  { title: "Create account", url: "/register" },
  { title: "My account", url: "/profile" },
  { title: "My orders", url: "/profile/orders" },
  { title: "Wishlist", url: "/profile/wishlists" },
];

const helpLinks = [
  { title: "All shops", url: "/shops" },
  { title: "Offers", url: "/offers" },
  { title: "Contact us", url: "/contact" },
  { title: "Checkout", url: "/checkout" },
];

const assurances = [
  {
    Icon: Wallet,
    title: "Cash on delivery",
    text: "Pay when your order arrives.",
  },
  {
    Icon: ShieldCheck,
    title: "Secure account",
    text: "Sign-in sessions use HTTP-only cookies.",
  },
  {
    Icon: PackageCheck,
    title: "Order history",
    text: "Every order is listed in your account.",
  },
];

const FooterColumn = ({
  title,
  links,
}: {
  title: string;
  links: { title: string; url: string }[];
}) => {
  const t = useT();
  return (
  <div>
    <h2 className="text-sm font-semibold text-foreground">{t(title)}</h2>
    <ul className="mt-4 space-y-2.5">
      {links.map((link) => (
        <li key={link.url}>
          <Link
            href={link.url}
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {t(link.title)}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);
};

const Footer = () => {
  const t = useT();
  const year = new Date().getFullYear();
  return (
    <footer className="mt-auto border-t border-border bg-background">
      {/* Assurance strip */}
      <div className="border-b border-border bg-secondary">
        <ul className="es-container grid gap-4 py-6 sm:grid-cols-3">
          {assurances.map(({ Icon, title, text }) => (
            <li key={title} className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-background text-foreground shadow-card">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold">{t(title)}</span>
                <span className="block text-sm text-foreground/70">{t(text)}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="es-container grid grid-cols-2 gap-10 py-12 md:grid-cols-4 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
            {t("Everyday essentials and electronics, with one cart and one checkout.")}
          </p>
        </div>

        <FooterColumn
          title={t("Shop")}
          links={[ELECTRONICS_SHOP, ...MENU_SHOPS.slice(0, 6)].map((s) => ({
            title: s.label,
            url: `/shops/${s.slug}`,
          }))}
        />
        <FooterColumn title={t("Account")} links={accountLinks} />
        <FooterColumn title={t("Help")} links={helpLinks} />
      </div>

      <div className="border-t border-border">
        <div className="es-container flex flex-col gap-2 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {t("EasyShop. All rights reserved.")}</p>
          <p>
            {t("Contact:")}{" "}
            <a
              href={CONTACT_PHONE_HREF}
              className="font-medium text-foreground/80 underline-offset-4 hover:underline"
            >
              {CONTACT_NAME} · {CONTACT_PHONE}
            </a>{" "}
            · {t(CONTACT_COUNTRY)} ·{" "}
            <a
              href={whatsAppHref(t("Hello EasyShop, I have a question about a product."))}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground/80 underline-offset-4 hover:underline"
            >
              {t("WhatsApp")}<span className="sr-only"> {t("(opens in a new tab)")}</span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
