"use client";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { AlertTriangle, SearchX } from "lucide-react";
import Link from "next/link";
import { ReactNode } from "react";

type StateMessageProps = {
  variant?: "empty" | "error";
  title: string;
  description?: string;
  action?: { label: string; href: string };
  icon?: ReactNode;
  className?: string;
};

/** Shared empty / error state block. */
const StateMessage = ({
  variant = "empty",
  title,
  description,
  action,
  icon,
  className,
}: StateMessageProps) => {
  const t = useT();
  return (
  <div
    role={variant === "error" ? "alert" : "status"}
    className={cn(
      "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-secondary/60 px-6 py-14 text-center",
      className
    )}
    data-testid={`state-${variant}`}
  >
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-background text-foreground shadow-card">
      {icon ??
        (variant === "error" ? (
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        ) : (
          <SearchX className="h-5 w-5" aria-hidden="true" />
        ))}
    </span>
    <h2 className="mt-4 text-lg font-semibold">{t(title)}</h2>
    {description && (
      <p className="mt-1.5 max-w-md text-sm text-foreground/70">{t(description)}</p>
    )}
    {action && (
      <Link
        href={action.href}
        className="mt-5 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-[#F0B800]"
      >
        {t(action.label)}
      </Link>
    )}
  </div>
);
};

export default StateMessage;
