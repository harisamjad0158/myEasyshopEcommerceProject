import { cn } from "@/lib/utils";

/** Route-level loading indicator: a calm spinner with an accessible label. */
const LoaderDots = ({ className }: { className?: string }) => {
  return (
    <div
      className={cn(className, "!min-h-[50vh]")}
      role="status"
      aria-live="polite"
    >
      <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-border border-t-primary" />
      <span className="sr-only">Loading…</span>
    </div>
  );
};

export default LoaderDots;
