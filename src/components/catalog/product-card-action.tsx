"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Loader2 } from "lucide-react";
import { catalogApi } from "@/lib/api/catalog.api";
import { localizePath } from "@/lib/market";
import { queryKeys } from "@/lib/query/query-keys";
import { cn } from "@/lib/utils";
import { useCartActions } from "@/hooks/use-cart";
import type { ProductListItem } from "@/types/catalog";
import { Button, buttonVariants } from "@/components/ui/button";

export interface ProductCardActionProps {
  product: ProductListItem;
  isOutOfStock: boolean;
}

/**
 * Conversion-focused action control rendered on ProductCard:
 * - Out of stock -> link to details
 * - Variant product -> "Select Options" link to PDP
 * - Simple in-stock product -> live single-click "Add to Cart" backed by PDP query cache & Redux cart drawer
 */
export function ProductCardAction({
  product,
  isOutOfStock,
}: ProductCardActionProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const country = product.pricing.country;
  const productHref = localizePath(`/products/${product.slug}`, country);
  const { addItem } = useCartActions(country);

  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  if (isOutOfStock) {
    return (
      <Link
        href={productHref}
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "h-9 w-full rounded-lg border-border/80 bg-transparent px-3 text-[12px] font-medium whitespace-nowrap text-muted-foreground shadow-none transition-colors duration-200 hover:border-foreground/25 hover:bg-surface-subtle/60 hover:text-foreground sm:h-10"
        )}
      >
        <span>View Details</span>
      </Link>
    );
  }

  if (product.productType === "variant") {
    return (
      <Link
        href={productHref}
        className={cn(
          buttonVariants({ variant: "outline", size: "sm" }),
          "h-9 w-full rounded-lg border-foreground/15 bg-transparent px-3 text-[12px] font-medium tracking-[0.015em] whitespace-nowrap text-foreground shadow-none transition-all duration-200 hover:border-primary hover:bg-primary hover:text-primary-foreground sm:h-10"
        )}
      >
        <span>Select Options</span>
      </Link>
    );
  }

  async function handleQuickAdd() {
    if (isAdding) {
      return;
    }
    setIsAdding(true);

    try {
      const detail = await queryClient.fetchQuery({
        queryKey: queryKeys.catalog.productBySlug(country, product.slug),
        queryFn: () => catalogApi.getProductBySlug(product.slug, country),
        staleTime: 60_000,
      });

      const defaultVariant =
        detail.variants.find(
          (variant) =>
            variant.id === detail.defaultVariantId &&
            variant.inStock &&
            variant.isPurchasable &&
            !variant.isOutOfStock
        ) ??
        detail.variants.find(
          (variant) =>
            variant.inStock && variant.isPurchasable && !variant.isOutOfStock
        );

      if (!defaultVariant || detail.productType === "variant") {
        router.push(productHref);
        return;
      }

      const outcome = addItem(detail, defaultVariant, 1, { openDrawer: true });
      if (
        outcome.status === "added" ||
        outcome.status === "updated" ||
        outcome.status === "capped"
      ) {
        setJustAdded(true);
        if (resetTimerRef.current !== null) {
          window.clearTimeout(resetTimerRef.current);
        }
        resetTimerRef.current = window.setTimeout(() => {
          setJustAdded(false);
        }, 1600);
      }
    } catch {
      router.push(productHref);
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <Button
      type="button"
      variant={justAdded ? "secondary" : "outline"}
      size="sm"
      disabled={isAdding}
      onClick={() => void handleQuickAdd()}
      className={cn(
        "h-9 w-full gap-1.5 rounded-lg border-foreground/15 bg-card/70 px-3 text-[12px] font-medium tracking-[0.015em] whitespace-nowrap text-foreground shadow-none transition-all duration-200 hover:border-primary hover:bg-primary hover:text-primary-foreground sm:h-10",
        justAdded &&
          "border-success/25 bg-success-soft text-success hover:border-success/25 hover:bg-success-soft hover:text-success"
      )}
    >
      {isAdding ? (
        <>
          <Loader2 aria-hidden="true" className="size-3.5 shrink-0 animate-spin" />
          <span>Adding…</span>
        </>
      ) : justAdded ? (
        <>
          <Check aria-hidden="true" className="size-3.5 shrink-0" />
          <span>Added to Bag</span>
        </>
      ) : (
        <span>Add to Cart</span>
      )}
    </Button>
  );
}
