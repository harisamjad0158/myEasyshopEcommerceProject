"use client";

import { useT } from "@/lib/i18n/client";
import StateMessage from "./StateMessage";

type NoProductFoundProps = {
  /** Link that clears search/filters for the current shop. */
  resetHref?: string;
};

const NoProductFound = ({ resetHref = "/shops" }: NoProductFoundProps) => {
  const t = useT();
  return (
    <StateMessage
      className="mt-6"
      title={t("No products found")}
      description={t("Try a different search term or remove some filters.")}
      action={{ label: t("Clear search and filters"), href: resetHref }}
    />
  );
};

export default NoProductFound;
