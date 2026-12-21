import Link from "next/link";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  /** Hide the wordmark below the sm breakpoint (icon-only on very small screens). */
  compact?: boolean;
};

/** EasyShop brand mark: gold bag tile + ink wordmark. */
export const LogoMark = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 40 40"
    aria-hidden="true"
    className={cn("h-9 w-9 shrink-0", className)}
  >
    <rect width="40" height="40" rx="10" fill="#FFC400" />
    <path
      d="M13 16h14l-1.2 13.2a2 2 0 0 1-2 1.8h-7.6a2 2 0 0 1-2-1.8L13 16Z"
      fill="none"
      stroke="#1F2937"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      d="M16.5 16v-2.5a3.5 3.5 0 0 1 7 0V16"
      fill="none"
      stroke="#1F2937"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

const Logo = ({ className, compact = false }: LogoProps) => {
  return (
    <Link
      href="/"
      aria-label="EasyShop home"
      className={cn("flex items-center gap-2.5 rounded-lg", className)}
    >
      <LogoMark />
      <span
        className={cn(
          "whitespace-nowrap text-xl font-bold tracking-tight text-foreground",
          compact && "hidden sm:inline"
        )}
      >
        Easy<span className="text-brand-strong">Shop</span>
      </span>
    </Link>
  );
};

export default Logo;
