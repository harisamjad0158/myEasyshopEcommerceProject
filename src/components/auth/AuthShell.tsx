"use client";

import { useT } from "@/lib/i18n/client";
import { LogoMark } from "@/assets/Logo";
import { Heart, Package, Wallet } from "lucide-react";
import { ReactNode } from "react";

const benefits = [
  { Icon: Package, text: "Track every order from your account" },
  { Icon: Heart, text: "Save favourites to your wishlist" },
  { Icon: Wallet, text: "Pay with cash on delivery" },
];

type AuthShellProps = {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  footer: ReactNode;
};

const AuthShell = ({ title, subtitle, children, footer }: AuthShellProps) => {
  const t = useT();
  return (
  <div className="bg-secondary">
    <div className="es-container flex justify-center py-10 md:py-16">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-border bg-card shadow-card lg:grid-cols-[1.1fr_0.9fr]">
        <div className="p-6 sm:p-10">
          <LogoMark className="h-10 w-10" />
          <h1 className="mt-5 text-2xl font-semibold sm:text-3xl">{t(title)}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{t(subtitle)}</p>
          <div className="mt-7">{children}</div>
          <div className="mt-6 border-t border-border pt-5 text-center text-sm">
            {footer}
          </div>
        </div>

        <aside className="relative hidden flex-col justify-between bg-ink p-10 text-background lg:flex">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              {t("EasyShop account")}
            </p>
            <p className="mt-3 text-2xl font-semibold leading-snug">
              {t("One account for every shop.")}
            </p>
          </div>
          <ul className="space-y-4">
            {benefits.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-background/85">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                {t(text)}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  </div>
);
};

export default AuthShell;
