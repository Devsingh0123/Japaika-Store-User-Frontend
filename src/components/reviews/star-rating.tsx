"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  xs: "size-3",
  sm: "size-3.5",
  md: "size-4",
  lg: "size-5",
} as const;

const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Exceptional",
};

export interface StarRatingDisplayProps {
  rating: number;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}

/**
 * Displays a 5-star rating with fractional fill accuracy in Japaika Burnished Gold.
 */
export function StarRatingDisplay({
  rating,
  size = "sm",
  className,
}: StarRatingDisplayProps) {
  const safeRating = Math.min(5, Math.max(0, Number(rating) || 0));
  const starSize = SIZE_CLASSES[size];

  return (
    <span
      role="img"
      aria-label={`${safeRating.toFixed(1)} out of 5 stars`}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const fillRatio = Math.min(1, Math.max(0, safeRating - (star - 1)));
        const fillPercent = Math.round(fillRatio * 100);

        return (
          <span key={star} className={cn("relative inline-flex shrink-0", starSize)}>
            <Star
              aria-hidden="true"
              className={cn(starSize, "text-border fill-border/55")}
            />
            {fillPercent > 0 ? (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${fillPercent}%` }}
              >
                <Star
                  aria-hidden="true"
                  className={cn(starSize, "text-accent fill-accent")}
                />
              </span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
}

export interface StarRatingInputProps {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
  id?: string;
  error?: string | null;
}

/**
 * Accessible interactive 1-to-5 star selector with hover preview and 44px touch targets.
 */
export function StarRatingInput({
  value,
  onChange,
  disabled = false,
  id,
  error,
}: StarRatingInputProps) {
  const [hovered, setHovered] = useState<number>(0);
  const displayRating = hovered > 0 ? hovered : value;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-3">
        <div
          id={id}
          role="radiogroup"
          aria-label="Star rating"
          aria-invalid={Boolean(error)}
          onMouseLeave={() => setHovered(0)}
          className="inline-flex items-center gap-1"
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const isSelected = value === star;
            const isLit = star <= displayRating;

            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={`${star} ${star === 1 ? "star" : "stars"} — ${RATING_LABELS[star]}`}
                disabled={disabled}
                onMouseEnter={() => setHovered(star)}
                onFocus={() => setHovered(star)}
                onBlur={() => setHovered(0)}
                onClick={() => onChange(star)}
                className={cn(
                  "inline-flex size-11 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50",
                  isLit
                    ? "border-accent/40 bg-accent-soft/75 text-accent"
                    : "border-border bg-card text-muted-foreground/45 hover:border-accent/30 hover:text-accent/70"
                )}
              >
                <Star
                  aria-hidden="true"
                  className={cn("size-5 transition-transform", isLit && "fill-current")}
                />
              </button>
            );
          })}
        </div>

        {displayRating > 0 ? (
          <span className="text-xs font-medium text-muted-foreground">
            {displayRating}/5 · {RATING_LABELS[displayRating]}
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">
            Select a star rating
          </span>
        )}
      </div>

      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
