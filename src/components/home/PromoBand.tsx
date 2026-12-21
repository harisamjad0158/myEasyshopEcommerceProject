import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

const promos = [
  {
    eyebrow: "Books",
    title: "Find your next read",
    text: "Reading collections for every shelf.",
    href: "/shops/books",
    image: "/books/book12.png",
    dark: true,
  },
  {
    eyebrow: "Beauty",
    title: "Makeup and skincare",
    text: "Everyday beauty essentials in one place.",
    href: "/shops/makeup",
    image: "/makeupImages/makeup10.png",
    dark: false,
  },
];

const PromoBand = () => (
  <section className="es-container pb-4" aria-label="Shop highlights">
    <div className="grid gap-4 md:grid-cols-2 lg:gap-5">
      {promos.map((p) => (
        <Link
          key={p.href}
          href={p.href}
          className={`group relative flex min-h-[220px] items-center overflow-hidden rounded-2xl p-7 sm:p-9 ${
            p.dark ? "bg-ink text-background" : "bg-secondary text-foreground"
          }`}
        >
          <div className="relative z-10 max-w-[58%]">
            <p className={p.dark ? "text-xs font-semibold uppercase tracking-[0.14em] text-primary" : "es-eyebrow"}>
              {p.eyebrow}
            </p>
            <h2 className="mt-2 text-2xl font-semibold leading-tight">{p.title}</h2>
            <p className={`mt-2 text-sm ${p.dark ? "text-background/75" : "text-foreground/70"}`}>
              {p.text}
            </p>
            <span className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground">
              Shop {p.eyebrow.toLowerCase()}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <Image
            src={p.image}
            alt=""
            width={220}
            height={260}
            className="es-product-img absolute -bottom-4 right-4 h-[200px] w-auto object-contain transition-transform duration-300 group-hover:-translate-y-1 sm:right-8 sm:h-[230px]"
          />
        </Link>
      ))}
    </div>
  </section>
);

export default PromoBand;
