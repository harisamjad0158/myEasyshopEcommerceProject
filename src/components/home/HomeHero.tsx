import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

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
  return (
    <section className="es-container pt-5 md:pt-8" aria-labelledby="hero-title">
      <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
        {/* Primary hero */}
        <div className="relative overflow-hidden rounded-2xl bg-secondary lg:col-span-2">
          <div className="grid items-center gap-6 p-7 sm:p-10 md:grid-cols-[1.1fr_0.9fr] lg:min-h-[420px] lg:p-12">
            <div>
              <p className="es-eyebrow">Welcome to EasyShop</p>
              <h1
                id="hero-title"
                className="mt-3 text-3xl font-bold leading-[1.1] text-foreground sm:text-4xl lg:text-5xl"
              >
                Everyday essentials from eight shops, one simple cart.
              </h1>
              <p className="mt-4 max-w-md text-base text-foreground/75">
                Browse gadgets, clothing, groceries, books and more, then check
                out once and pay on delivery.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/shops"
                  className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-[#F0B800]"
                >
                  Start shopping
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="#featured"
                  className="inline-flex h-12 items-center rounded-lg border border-input bg-background px-6 text-sm font-semibold text-foreground transition-colors hover:border-foreground/40"
                >
                  See featured products
                </Link>
              </div>
            </div>

            <div className="relative mx-auto hidden aspect-square w-full max-w-[340px] sm:block">
              <div className="absolute inset-6 rounded-full bg-background" />
              <Image
                src="/gadgetsImages/AamazfitGTR3.png"
                alt=""
                fill
                priority
                sizes="340px"
                className="es-product-img object-contain p-10"
              />
              <div className="absolute -left-2 bottom-4 flex h-24 w-24 items-center justify-center rounded-2xl border border-border bg-background shadow-card">
                <Image src="/bagsImages/bag10.png" alt="" width={72} height={72} className="h-[72px] w-[72px] object-contain" />
              </div>
              <div className="absolute -right-1 top-6 flex h-24 w-20 items-center justify-center rounded-2xl border border-border bg-background shadow-card">
                <Image src="/books/book10.png" alt="" width={56} height={76} className="h-[76px] w-auto object-contain" />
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
                <p className="es-eyebrow">{card.eyebrow}</p>
                <h2 className="mt-2 text-lg font-semibold leading-snug">
                  {card.title}
                </h2>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-primary decoration-2 underline-offset-4">
                  Shop now
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
              <Image
                src={card.image}
                alt=""
                width={180}
                height={180}
                className="es-product-img absolute -right-2 bottom-1/2 h-[150px] w-[150px] translate-y-1/2 object-contain transition-transform duration-300 group-hover:scale-105"
              />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HomeHero;
