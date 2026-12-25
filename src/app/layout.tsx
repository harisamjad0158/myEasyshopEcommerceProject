import { getLocale, getT } from "@/lib/i18n/server";
import { LocaleProvider } from "@/lib/i18n/client";
import { messagesFor } from "@/lib/i18n/translate";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import MotionProvider from "@/components/providers/MotionProvider";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AddedCart from "@/components/AddedCart";
import StoreProvider from "@/app/StoreProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import MobileBottomMenu from "@/components/MobileBottomMenu";
import CompareBar from "@/components/electronics/CompareBar";
import { Toaster } from "@/components/ui/toaster";
import WhatsAppButton from "@/components/WhatsAppButton";
import ScrollToTopBtn from "@/components/ScrollToTopBtn";
import { AuthProvider } from "@/components/providers/AuthProvider";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const siteUrl = process.env.APP_URL || process.env.NEXTAUTH_URL || "http://127.0.0.1:3100";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "EasyShop — Online Shopping",
  description:
    "Shop mobiles and electronics, fashion, grocery, books and more at EasyShop. Cash on delivery on every order.",
  applicationName: "EasyShop",
  openGraph: {
    type: "website",
    siteName: "EasyShop",
    title: "EasyShop — Online Shopping",
    description: "Online shopping, made easy.",
  },
  twitter: { card: "summary_large_image", title: "EasyShop — Online Shopping" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0D111C" },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = await getT();
  const locale = await getLocale();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang={locale} className={inter.variable} suppressHydrationWarning>
      <body className="font-sans">
        <LocaleProvider locale={locale} messages={messagesFor(locale)}>
        <StoreProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem
            disableTransitionOnChange
            nonce={nonce}
          >
            <MotionProvider>
            <AuthProvider>
              <div className="flex min-h-screen flex-col">
                <a
                  href="#main-content"
                  className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
                >
                  {t("Skip to content")}
                </a>
                <Navbar />
                <main id="main-content" className="flex-1 pb-16 md:pb-0">
                  {children}
                </main>
                <Footer />
                <AddedCart />
                <CompareBar />
                <MobileBottomMenu />
                <WhatsAppButton />
                <ScrollToTopBtn />
                <Toaster />
              </div>
            </AuthProvider>
            </MotionProvider>
          </ThemeProvider>
        </StoreProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
