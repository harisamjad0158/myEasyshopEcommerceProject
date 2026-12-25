import Link from "next/link";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  /** Hide the wordmark below the sm breakpoint (icon-only on very small screens). */
  compact?: boolean;
};

/** EasyShop brand mark: charcoal shopping bag with a smile on a golden tile. */
export const LogoMark = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 64 64"
    aria-hidden="true"
    className={cn("h-9 w-9 shrink-0", className)}
  >
    <rect width="64" height="64" rx="14" fill="#FFC400" />
    <path
      d="M23 22v-3.5a9 9 0 0 1 18 0V22"
      fill="none"
      stroke="#1F2937"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <path
      d="M15.6 22.5h32.8a2 2 0 0 1 2 1.86l1.9 25.5A4 4 0 0 1 48.3 54H15.7a4 4 0 0 1-4-4.14l1.9-25.5a2 2 0 0 1 2-1.86Z"
      fill="#1F2937"
    />
    <path
      d="M24 34.5c2.2 3.6 5 5.4 8 5.4s5.8-1.8 8-5.4"
      fill="none"
      stroke="#FFC400"
      strokeWidth="4"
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
