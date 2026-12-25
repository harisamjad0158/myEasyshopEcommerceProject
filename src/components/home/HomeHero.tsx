"use client";

import { useT } from "@/lib/i18n/client";
import { whatsAppHref } from "@/lib/contact";
import { electronicsHref } from "@/lib/electronics";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";

const sideCards = [
  {
    eyebrow: "Gadgets",
    title: "Smartwatches & accessories",
    href: "/shops/gadgets",
    image: "/gadgetsImages/AmaazfitT-Rex.png",
    tone: "bg-secondary",
  },
  {
    eyebrow: "Grocery",
    title: "Pantry and fresh picks",
    href: "/shops/grocery",
    image: "/groceryImages/bananas.png",
    tone: "bg-brand-soft",
  },
];

const HomeHero = () => {
  const t = useT();
  return (
    <section className="es-container pt-5 md:pt-8" aria-labelledby="hero-title">
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
        {/* Primary hero */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-soft via-secondary to-secondary lg:col-span-2">
          <div className="grid items-center gap-6 p-7 sm:p-10 md:grid-cols-[1.1fr_0.9fr] lg:min-h-[420px] lg:p-12">
            <div>
              <p className="es-eyebrow">{t("Welcome to EasyShop")}</p>
              <h1
                id="hero-title"
                className="mt-3 text-3xl font-bold leading-[1.1] text-foreground sm:text-4xl lg:text-5xl"
              >
                {t("Your Everyday Needs, Just a Click Away.")}
              </h1>
              <p className="mt-4 max-w-md text-base text-foreground/75">
                {t("Enjoy flexible payment options! Pay securely with PayPal or Klarna, or choose Cash on Delivery.")}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href={electronicsHref()}
                  className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-[#F0B800]"
                >
                  {t("Shop phones & gadgets")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/shops"
                  className="inline-flex h-12 items-center rounded-lg border border-input bg-background px-6 text-sm font-semibold text-foreground transition-colors hover:border-foreground/40"
                >
                  {t("See all shops")}
                </Link>
              </div>
              <a
                href={whatsAppHref(t("Hello EasyShop, I have a question about a product."))}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="whatsapp-home"
                className="mt-5 inline-flex items-center gap-2 text-sm font-medium underline-offset-4 hover:underline"
              >
                <FaWhatsapp className="h-5 w-5 text-[#128C7E] dark:text-[#25D366]" aria-hidden="true" />
                {t("Not sure what to buy? Ask us on WhatsApp")}
                <span className="sr-only"> {t("(opens in a new tab)")}</span>
              </a>
            </div>

            <div className="relative mx-auto hidden aspect-square w-full max-w-[340px] sm:block">
              <div className="absolute inset-6 overflow-hidden rounded-full bg-white dark:bg-[#e4e7ec]">
              <Image
                src="/electronics/photos/samsung-galaxy-s26-ultra.webp"
                alt=""
                fill
                priority
                sizes="340px"
                className="es-product-img object-contain p-5 dark:mix-blend-multiply"
              />
              </div>
              <div className="es-float absolute -left-2 bottom-4 flex h-24 w-24 items-center justify-center rounded-2xl border border-border bg-white shadow-card">
                <Image src="/bagsImages/bag10.png" alt="" width={72} height={72} className="h-[72px] w-[72px] object-contain" />
              </div>
              <div className="es-float absolute -right-1 top-6 [animation-delay:-3s] flex h-24 w-20 items-center justify-center rounded-2xl border border-border bg-white shadow-card">
                <Image src="/gadgetsImages/AamazfitGTR3.png" alt="" width={64} height={76} className="es-product-img h-[70px] w-auto object-contain" />
              </div>
            </div>
          </div>
        </div>

        {/* Secondary cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:gap-5">
          {sideCards.map((card) => (
            <Link
              key={card.href}
              href={card.href}
              className={`group relative flex min-h-[180px] items-center overflow-hidden rounded-2xl ${card.tone} p-6 transition-shadow hover:shadow-card-hover`}
            >
              <div className="relative z-10 max-w-[55%]">
                <p className="es-eyebrow">{t(card.eyebrow)}</p>
                <h2 className="mt-2 text-lg font-semibold leading-snug">
                  {t(card.title)}
                </h2>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-primary decoration-2 underline-offset-4">
                  {t("Shop now")}
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
              <span className="absolute bottom-1/2 right-4 flex h-[136px] w-[136px] translate-y-1/2 items-center justify-center overflow-hidden rounded-full bg-white">
                <Image
                  src={card.image}
                  alt=""
                  width={180}
                  height={180}
                  className="es-product-img h-[104px] w-[104px] object-contain transition-transform duration-300 group-hover:scale-105"
                />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HomeHero;
