"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  FileCheck2,
  Gem,
  ShoppingBag,
  X,
} from "lucide-react";
import { formatCartVariantLabel } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import { localizePath } from "@/lib/market";
import { cn } from "@/lib/utils";
import type { ResolvedWishlistItem } from "@/types/wishlist";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";

export interface WishlistItemCardProps {
  item: ResolvedWishlistItem;
  inCartQty: number;
  onAddToCart: (item: ResolvedWishlistItem) => void;
  onRemove: (productId: string, productName?: string) => void;
}

export function WishlistItemCard({
  item,
  inCartQty,
  onAddToCart,
  onRemove,
}: WishlistItemCardProps) {
  const isAvailable = item.status === "available";
  const isSelectVariant = item.status === "select_variant";
  const isUnavailable = item.status === "unavailable";
  const isOutOfStock = item.status === "out_of_stock";

  const variantLabel = formatCartVariantLabel(item);
  const hasSale =
    !isUnavailable &&
    item.salePrice !== null &&
    item.unitPrice > item.effectivePrice &&
    item.discountPercent > 0;
  const isMaxInCart =
    isAvailable && item.stockQuantity > 0 && inCartQty >= item.stockQuantity;

  const productHref = localizePath(
    item.variantId
      ? `/products/${item.slug}?variant=${encodeURIComponent(item.variantId)}`
      : `/products/${item.slug}`,
    item.country
  );

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-border/85 bg-card transition-colors hover:border-foreground/20">
      {/* Studio Image Frame */}
      <div className="relative bg-surface-warm/70">
        <Link
          href={productHref}
          aria-label={`View ${item.name}`}
          className="relative block aspect-square w-full overflow-hidden p-3 sm:p-4 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/40"
        >
          {item.imageUrl ? (
            <div className="relative h-full w-full overflow-hidden rounded-lg bg-white">
              <Image
                src={item.imageUrl}
                alt={item.imageAlt}
                fill
                loading="lazy"
                unoptimized={!isNextOptimizedImageUrl(item.imageUrl)}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className={cn(
                  "object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]",
                  (isOutOfStock || isUnavailable) && "opacity-65 grayscale-[25%]"
                )}
              />
            </div>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-lg bg-surface-subtle/80 p-6 text-muted-foreground">
              <Gem aria-hidden="true" className="size-8 text-accent/70" />
            </div>
          )}
        </Link>

        {/* Top-Left Status / Discount Badge */}
        <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
          {isUnavailable ? (
            <Badge
              variant="default"
              className="bg-primary/90 text-primary-foreground"
            >
              Unavailable
            </Badge>
          ) : isOutOfStock ? (
            <Badge
              variant="default"
              className="bg-primary/90 text-primary-foreground"
            >
              Out of Stock
            </Badge>
          ) : hasSale && !item.hasPriceRange ? (
            <Badge variant="default" className="bg-accent text-accent-foreground">
              -{item.discountPercent}%
            </Badge>
          ) : null}
        </div>

        {/* Top-Right Remove Button (44x44px touch target) */}
        <button
          type="button"
          onClick={() => onRemove(item.productId, item.name)}
          aria-label={`Remove ${item.name} from wishlist`}
          className="absolute top-2.5 right-2.5 z-20 inline-flex size-11 items-center justify-center rounded-full border border-border/80 bg-card/92 text-muted-foreground shadow-xs backdrop-blur-xs transition-colors hover:border-destructive/35 hover:bg-destructive-soft hover:text-destructive focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        {item.categoryName ? (
          <p className="truncate text-xs text-muted-foreground">
            {item.categoryName}
          </p>
        ) : null}

        <h2 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-foreground sm:text-base">
          <Link
            href={productHref}
            className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:underline"
          >
            {item.name}
          </Link>
        </h2>

        {variantLabel ? (
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {variantLabel}
          </p>
        ) : isSelectVariant ? (
          <p className="mt-1 text-xs text-muted-foreground">
            Multiple options available
          </p>
        ) : null}

        {item.hasCertificate && !isUnavailable ? (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary">
            <FileCheck2 aria-hidden="true" className="size-3.5 text-accent" />
            <span>With Certificate</span>
          </p>
        ) : null}

        {/* Pricing & Stock */}
        <div className="mt-auto pt-4">
          {!isUnavailable ? (
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
              <span className="text-base font-semibold text-foreground">
                {item.hasPriceRange
                  ? `From ${formatPrice(item.minPrice, item.currency)}`
                  : formatPrice(item.effectivePrice, item.currency)}
              </span>

              {hasSale && !item.hasPriceRange ? (
                <span className="text-xs text-muted-foreground line-through">
                  {formatPrice(item.unitPrice, item.currency)}
                </span>
              ) : null}
            </div>
          ) : (
            <p className="text-xs font-medium text-destructive">
              No longer available in this region
            </p>
          )}

          {isAvailable ? (
            <p
              className={cn(
                "mt-1 text-[11px] font-medium",
                item.isLowStock ? "text-warning" : "text-success"
              )}
            >
              {item.isLowStock
                ? `Only ${item.stockQuantity} left in stock`
                : "In Stock"}
            </p>
          ) : isOutOfStock ? (
            <p className="mt-1 text-[11px] font-medium text-muted-foreground">
              Currently out of stock
            </p>
          ) : null}

          {/* Primary Conversion CTA */}
          <div className="mt-3.5">
            {isAvailable ? (
              <Button
                type="button"
                variant={isMaxInCart ? "outline" : "default"}
                size="default"
                onClick={() => onAddToCart(item)}
                className="min-h-11 w-full gap-2 text-xs font-semibold"
              >
                <ShoppingBag aria-hidden="true" className="size-4" />
                <span>
                  {isMaxInCart
                    ? `In Cart (${inCartQty}) — View Cart`
                    : inCartQty > 0
                      ? `Add Another (${inCartQty} in Cart)`
                      : "Add to Cart"}
                </span>
              </Button>
            ) : isSelectVariant ? (
              <Link
                href={productHref}
                className={cn(
                  buttonVariants({ variant: "default", size: "default" }),
                  "min-h-11 w-full gap-1.5 text-xs font-semibold"
                )}
              >
                <span>Select Option</span>
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="default"
                disabled
                className="min-h-11 w-full text-xs font-semibold"
              >
                {isUnavailable ? "Unavailable" : "Out of Stock"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
