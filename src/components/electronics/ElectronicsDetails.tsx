"use client";

import { useT } from "@/lib/i18n/client";
import { ExternalLink, Info } from "lucide-react";

type ElectronicsDetailsProps = {
  product: ElectronicsProduct;
};

const SPEC_LABELS: [keyof ElectronicsSpecs, string][] = [
  ["display", "Display"],
  ["processor", "Processor"],
  ["ram", "RAM"],
  ["camera", "Camera"],
  ["battery", "Battery"],
  ["os", "Operating system"],
  ["connectivity", "Connectivity"],
  ["compatibility", "Compatible with"],
];

const hostname = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/**
 * Specifications, official sources and transparency notes for an
 * electronics product. Only values present in the product document are shown.
 */
const ElectronicsDetails = ({ product }: ElectronicsDetailsProps) => {
  const t = useT();
  const specs = SPEC_LABELS.filter(([key]) => product.specs?.[key]);
  const sources = (product.sources ?? []).filter((url) => /^https:\/\//.test(url));

  return (
    <section className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" aria-labelledby="specs-title" data-testid="electronics-details">
      <div>
        <h2 id="specs-title" className="text-xl font-semibold">
          {t("Specifications")}
        </h2>
        {specs.length > 0 ? (
          <dl className="mt-4 divide-y divide-border rounded-xl border border-border">
            {product.model && (
              <div className="grid gap-1 p-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-sm font-medium text-muted-foreground">{t("Model")}</dt>
                <dd className="text-sm">{product.model}</dd>
              </div>
            )}
            {specs.map(([key, label]) => (
              <div key={key} className="grid gap-1 p-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-sm font-medium text-muted-foreground">{t(label)}</dt>
                <dd className="text-sm">{product.specs?.[key]}</dd>
              </div>
            ))}
            {product.storageOptions && product.storageOptions.length > 0 && (
              <div className="grid gap-1 p-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-sm font-medium text-muted-foreground">{t("Storage options")}</dt>
                <dd className="text-sm">{product.storageOptions.join(", ")}</dd>
              </div>
            )}
            {product.releaseYear && (
              <div className="grid gap-1 p-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-sm font-medium text-muted-foreground">{t("Release year")}</dt>
                <dd className="text-sm">{product.releaseYear}</dd>
              </div>
            )}
          </dl>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            {t("The manufacturer's page we verified lists no further specifications for this item.")}
          </p>
        )}
        {product.catalogNote && (
          <p className="mt-3 text-sm text-muted-foreground">{t("Note:")} {product.catalogNote}</p>
        )}
      </div>

      <aside className="space-y-4">
        <div className="rounded-xl border border-border p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Info className="h-4 w-4" aria-hidden="true" />
            {t("About this listing")}
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-foreground/80">
            {product.isDemoPrice && <li>{t("The price shown is a demonstration price, not a manufacturer or retailer offer.")}</li>}
            {product.isDemoStock && <li>{t("Stock levels are demonstration values.")}</li>}
            {product.imageIsIllustration ? (
              <li>{t("The image is an EasyShop illustration, not a manufacturer photo.")}</li>
            ) : product.imageSource ? (
              <li>
                {t("Product photo:")} {product.brand ?? t("manufacturer")} (
                <a
                  href={product.imageSource}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="underline underline-offset-2 hover:text-foreground"
                >
                  {t("official page")}
                </a>
                ).
              </li>
            ) : null}
            {typeof product.officialPriceEUR === "number" && (
              <li>
                {t("Price on the manufacturer's official page when verified: €")}
                {product.officialPriceEUR.toFixed(2)}.
              </li>
            )}
          </ul>
        </div>

        {sources.length > 0 && (
          <div className="rounded-xl border border-border p-4">
            <h3 className="text-sm font-semibold">{t("Official sources")}</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {sources.map((url) => (
                <li key={url}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex items-center gap-1 break-all underline underline-offset-4 hover:text-brand-strong"
                  >
                    {hostname(url)}
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="sr-only"> {t("(opens in a new tab)")}</span>
                  </a>
                </li>
              ))}
            </ul>
            {product.verifiedAt && (
              <p className="mt-2 text-xs text-muted-foreground">
                {t("Verified on")} {product.verifiedAt}
              </p>
            )}
          </div>
        )}
      </aside>
    </section>
  );
};

export default ElectronicsDetails;
