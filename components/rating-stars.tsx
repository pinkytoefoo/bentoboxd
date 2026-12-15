import { Star } from "lucide-react";

export function RatingStars({
  value,
  className = "",
}: {
  value: number;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex gap-0.5 ${className}`}
      role="img"
      aria-label={`${value} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className="relative block size-5" aria-hidden="true">
          <Star className="absolute size-5 text-muted-foreground/40" />
          <span
            className="absolute inset-y-0 left-0 overflow-hidden"
            style={{
              width: `${Math.max(0, Math.min(1, value - star + 1)) * 100}%`,
            }}
          >
            <Star className="size-5 fill-amber-400 text-amber-400" />
          </span>
        </span>
      ))}
    </span>
  );
}
