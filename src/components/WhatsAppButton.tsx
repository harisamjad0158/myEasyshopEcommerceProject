"use client";

import { useT } from "@/lib/i18n/client";
import { whatsAppHref } from "@/lib/contact";
import { useAppSelector } from "@/lib/hooks";
import { useIsClient } from "@/lib/use-is-client";
import { cn } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { FaWhatsapp } from "react-icons/fa";

/** Hidden where a floating button could cover the order or sign-in buttons. */
const HIDDEN_ON = ["/checkout", "/login", "/register"];

/** Floating "ask us on WhatsApp" button, above the mobile bar and compare tray. */
const WhatsAppButton = () => {
  const t = useT();
  const pathname = usePathname();
  const isClient = useIsClient();
  const comparing = useAppSelector((state) => state.compareSlice.items.length > 0);
  if (HIDDEN_ON.some((path) => pathname.startsWith(path))) return null;

  return (
    <a
      href={whatsAppHref(t("Hello EasyShop, I have a question about a product."))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("Ask us on WhatsApp (opens in a new tab)")}
      data-testid="whatsapp-float"
      className={cn(
        "fixed right-4 z-30 flex h-14 min-w-14 items-center justify-center gap-2 rounded-full bg-[#25D366] text-sm font-semibold text-[#0B1F14] shadow-card-hover transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:right-6 md:px-5",
        isClient && comparing && pathname !== "/compare" ? "bottom-48 md:bottom-24" : "bottom-20 md:bottom-6"
      )}
    >
      <FaWhatsapp className="h-7 w-7" aria-hidden="true" />
      <span className="hidden md:inline">{t("Ask us on WhatsApp")}</span>
    </a>
  );
};

export default WhatsAppButton;
