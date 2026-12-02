"use client";

import { motion } from "motion/react";
import { Heart } from "lucide-react";
import type { MarketCountry } from "@/lib/market";
import { cn } from "@/lib/utils";
import { useWishlistToggle } from "@/hooks/use-wishlist";
import type { ProductDetail } from "@/types/catalog";
import { Button } from "@/components/ui/button";

export interface WishlistToggleButtonProps {
  country: MarketCountry;
  productId: string;
  slug: string;
  productName: string;
  variantId?: string | null;
  product?: ProductDetail;
  variant: "card" | "pdp";
  className?: string;
}

export function WishlistToggleButton({
  country,
  productId,
  slug,
  productName,
  variantId = null,
  product,
  variant,
  className,
}: WishlistToggleButtonProps) {
  const { isSaved, toggle } = useWishlistToggle(country, productId);

  const label = isSaved
    ? `Remove ${productName} from wishlist`
    : `Save ${productName} to wishlist`;

  const handleClick = () => {
    toggle({
      slug,
      variantId,
      productName,
      product,
    });
  };

  if (variant === "pdp") {
    return (
      <Button
        type="button"
        variant="outline"
        size="lg"
        aria-pressed={isSaved}
        aria-label={label}
        onClick={handleClick}
        className={cn(
          "min-h-11 flex-1 gap-2 sm:flex-initial",
          isSaved &&
            "border-destructive/35 bg-destructive-soft/50 text-destructive hover:bg-destructive-soft hover:text-destructive",
          className
        )}
      >
        <motion.span
          key={isSaved ? "saved" : "unsaved"}
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="inline-flex items-center"
        >
          <Heart
            aria-hidden="true"
            className={cn("size-4", isSaved && "fill-current")}
          />
        </motion.span>
        <span>{isSaved ? "Saved" : "Save"}</span>
      </Button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={isSaved}
      aria-label={label}
      onClick={handleClick}
      className={cn(
        "absolute top-2.5 right-2.5 z-20 inline-flex size-8.5 items-center justify-center rounded-full bg-white/80 text-foreground/75 backdrop-blur-md transition-all duration-200 before:absolute before:-inset-1.5 hover:bg-white hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:top-3 sm:right-3",
        isSaved && "bg-white text-destructive hover:text-destructive",
        className
      )}
    >
      <motion.span
        key={isSaved ? "saved" : "unsaved"}
        initial={{ scale: 0.78 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.16, ease: "easeOut" }}
        className="inline-flex items-center justify-center"
      >
        <Heart
          aria-hidden="true"
          className={cn("size-4", isSaved && "fill-current")}
        />
      </motion.span>
    </button>
  );
}
