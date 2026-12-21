import { cn } from "@/lib/utils";
import { Star } from "lucide-react";

type RatingStarProps = {
  ratingNumber: number;
  className?: string;
};

/** Read-only star rating; fills stars by whole and partial value. */
const RatingStar = ({ ratingNumber, className }: RatingStarProps) => {
  const value = Math.max(0, Math.min(5, Number(ratingNumber) || 0));
  return (
    <div
      className={cn("flex items-center gap-0.5", className)}
      role="img"
      aria-label={`Rated ${value.toFixed(1)} out of 5`}
    >
      {Array.from({ length: 5 }, (_, index) => {
        const fill = Math.max(0, Math.min(1, value - index));
        return (
          <span key={`star-${index}`} className="relative h-4 w-4">
            <Star className="absolute inset-0 h-4 w-4 text-border" fill="currentColor" aria-hidden="true" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="h-4 w-4 text-primary" fill="currentColor" aria-hidden="true" />
            </span>
          </span>
        );
      })}
    </div>
  );
};

export default RatingStar;
