import { getT } from "@/lib/i18n/server";
import { STOREFRONT_SHOPS } from "@/lib/storefront";
import Link from "next/link";

const NotFound = async () => {
  const t = await getT();
  return (
    <div className="es-container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="es-eyebrow">{t("Error 404")}</p>
      <h1 className="mt-3 text-3xl font-semibold md:text-4xl">
        {t("We can't find that page")}
      </h1>
      <p className="mt-2 max-w-md text-foreground/70">
        {t("The link may be broken or the page may have moved. Try one of our shops instead.")}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-[#F0B800]"
        >
          {t("Go to homepage")}
        </Link>
        <Link
          href="/shops"
          className="inline-flex h-11 items-center rounded-lg border border-input px-5 text-sm font-semibold hover:border-foreground/40"
        >
          {t("Browse all shops")}
        </Link>
      </div>
      <ul className="mt-10 flex max-w-xl flex-wrap justify-center gap-2">
        {STOREFRONT_SHOPS.map((s) => (
          <li key={s.slug}>
            <Link href={`/shops/${s.slug}`} className="es-chip">
              {t(s.label)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default NotFound;
