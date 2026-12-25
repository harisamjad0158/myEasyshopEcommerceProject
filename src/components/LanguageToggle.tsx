"use client";

import { useLocale, useT } from "@/lib/i18n/client";
import { LOCALES, LOCALE_COOKIE, type Locale } from "@/lib/i18n/format";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

const NAMES: Record<Locale, string> = { en: "English", de: "Deutsch" };

const saveLocale = (locale: Locale) => {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
};

/** English / German switch; the choice is remembered on this device. */
const LanguageToggle = ({ className }: { className?: string }) => {
  const t = useT();
  const current = useLocale();
  const router = useRouter();

  return (
    <div
      role="group"
      aria-label={t("Language")}
      className={cn("flex h-10 items-center rounded-lg border border-input p-1", className)}
    >
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          aria-label={NAMES[locale]}
          aria-pressed={locale === current}
          onClick={() => {
            saveLocale(locale);
            router.refresh();
          }}
          className={cn(
            "h-full rounded-md px-2 text-xs font-semibold uppercase transition-colors",
            locale === current ? "bg-primary text-primary-foreground" : "text-foreground/70 hover:text-foreground"
          )}
        >
          {locale}
        </button>
      ))}
    </div>
  );
};

export default LanguageToggle;
