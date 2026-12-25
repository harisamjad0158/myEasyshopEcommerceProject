"use client";

import { useT } from "@/lib/i18n/client";
import { AlertTriangle, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "./ui/button";

type ErrorViewProps = {
  error: Error & { digest?: string };
  reset: () => void;
  title?: string;
};

/** Shared route error boundary UI. */
const ErrorView = ({ error, reset, title = "Something went wrong" }: ErrorViewProps) => {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="es-container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center" role="alert">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold">{t(title)}</h1>
      <p className="mt-2 max-w-md text-foreground/70">
        {t("We couldn't load this page. Please try again, or head back to the homepage.")}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={() => reset()}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {t("Try again")}
        </Button>
        <Button variant="outline" asChild>
          <Link href="/">{t("Go to homepage")}</Link>
        </Button>
      </div>
      {error.digest && (
        <p className="mt-6 text-xs text-muted-foreground">{t("Reference:")} {error.digest}</p>
      )}
    </div>
  );
};

export default ErrorView;
