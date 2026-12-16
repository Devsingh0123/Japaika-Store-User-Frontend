"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  FileCheck2,
  Gem,
  Minus,
  Plus,
  Trash2,
} from "lucide-react";
import { formatCartVariantLabel } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import { localizePath } from "@/lib/market";
import { cn } from "@/lib/utils";
import type { ResolvedCartItem } from "@/types/cart";
import { Badge } from "@/components/ui/badge";

export interface CartItemRowProps {
  item: ResolvedCartItem;
  variant: "drawer" | "page";
  onUpdateQuantity: (
    variantId: string,
    nextQuantity: number,
    liveMaxStock?: number,
    productName?: string
  ) => void;
  onRemove: (variantId: string, productName?: string) => void;
  onNavigate?: () => void;
}

export function CartItemRow({
  item,
  variant,
  onUpdateQuantity,
  onRemove,
  onNavigate,
}: CartItemRowProps) {
  const isDrawer = variant === "drawer";
  const isAvailable = item.status === "available";
  const variantLabel = formatCartVariantLabel(item);
  const hasSale =
    isAvailable &&
    item.salePrice !== null &&
    item.unitPrice > item.effectivePrice &&
    item.discountPercent > 0;
  const lineTotal = item.effectivePrice * item.quantity;
  const atMaxStock = isAvailable && item.quantity >= item.stockQuantity;

  const productHref = localizePath(
    `/products/${item.slug}?variant=${encodeURIComponent(item.variantId)}`,
    item.country
  );

  return (
    <article
      className={cn(
        "flex gap-3.5 sm:gap-4",
        isDrawer
          ? "border-b border-border/80 py-4 last:border-b-0"
          : "rounded-xl border border-border/85 bg-card p-4 sm:p-5",
        !isAvailable && "bg-surface-subtle/60"
      )}
    >
      {/* Thumbnail */}
      <Link
        href={productHref}
        onClick={onNavigate}
        aria-label={`View ${item.name}`}
        className={cn(
          "relative shrink-0 overflow-hidden rounded-lg border border-border/80 bg-surface-warm/70 p-1.5 transition-colors hover:border-foreground/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          isDrawer ? "size-20" : "size-20 sm:size-28"
        )}
      >
        {item.imageUrl ? (
          <div className="relative h-full w-full overflow-hidden rounded-md bg-white">
            <Image
              src={item.imageUrl}
              alt={item.imageAlt}
              fill
              loading="lazy"
              unoptimized={!isNextOptimizedImageUrl(item.imageUrl)}
              sizes={isDrawer ? "80px" : "(max-width: 640px) 80px, 112px"}
              className={cn(
                "object-contain",
                !isAvailable && "opacity-60 grayscale-[30%]"
              )}
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-md bg-surface-subtle text-muted-foreground">
            <Gem aria-hidden="true" className="size-6 text-accent/70" />
          </div>
        )}
      </Link>

      {/* Details & Controls */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            {item.categoryName && !isDrawer ? (
              <p className="text-[11px] font-medium text-muted-foreground">
                {item.categoryName}
              </p>
            ) : null}

            <h3
              className={cn(
                "font-semibold leading-snug text-foreground",
                isDrawer ? "line-clamp-2 text-sm" : "text-base sm:text-lg"
              )}
            >
              <Link
                href={productHref}
                onClick={onNavigate}
                className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:underline"
              >
                {item.name}
              </Link>
            </h3>

            {/* Mandatory Variant Details */}
            {variantLabel ? (
              <p className="text-xs leading-relaxed text-muted-foreground">
                {variantLabel}
              </p>
            ) : null}

            {!isDrawer && (item.sku || (item.hasCertificate && isAvailable)) ? (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
                {item.sku ? (
                  <span className="font-mono uppercase tracking-wide">
                    SKU: {item.sku}
                  </span>
                ) : null}
                {item.hasCertificate && isAvailable ? (
                  <span className="inline-flex items-center gap-1 font-medium text-primary">
                    <FileCheck2
                      aria-hidden="true"
                      className="size-3 text-accent"
                    />
                    <span>With Certificate</span>
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onRemove(item.variantId, item.name)}
            aria-label={`Remove ${item.name} from cart`}
            className="inline-flex size-11 shrink-0 -mr-2 -mt-1.5 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive-soft hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          >
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        </div>

        {/* Status / Stock Notices */}
        {item.status === "unavailable" ? (
          <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-destructive">
            <AlertTriangle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>No longer available in this region.</span>
          </div>
        ) : item.status === "out_of_stock" ? (
          <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-destructive">
            <AlertTriangle aria-hidden="true" className="size-3.5 shrink-0" />
            <span>Currently out of stock.</span>
          </div>
        ) : (
          <>
            {item.adjustedFromQuantity ? (
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-warning-soft px-2.5 py-1 text-[11px] font-medium text-warning">
                <AlertTriangle
                  aria-hidden="true"
                  className="size-3.5 shrink-0"
                />
                <span>
                  Quantity adjusted from {item.adjustedFromQuantity} to{" "}
                  {item.quantity} based on current stock.
                </span>
              </p>
            ) : null}

            {item.isLowStock ? (
              <p className="mt-1.5 text-[11px] font-medium text-warning">
                Only {item.stockQuantity} left in stock
              </p>
            ) : null}
          </>
        )}

        {/* Bottom Row: Quantity Stepper + Pricing */}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
          {isAvailable ? (
            <div className="space-y-1">
              <div
                role="group"
                aria-label={`Quantity for ${item.name}`}
                className="inline-flex items-center rounded-lg border border-border bg-background"
              >
                <button
                  type="button"
                  onClick={() =>
                    onUpdateQuantity(
                      item.variantId,
                      item.quantity - 1,
                      item.stockQuantity,
                      item.name
                    )
                  }
                  disabled={item.quantity <= 1}
                  aria-label={`Decrease quantity of ${item.name}`}
                  className="inline-flex size-11 items-center justify-center rounded-l-lg text-foreground transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40"
                >
                  <Minus aria-hidden="true" className="size-3.5" />
                </button>
                <span
                  aria-live="polite"
                  className="min-w-9 text-center text-sm font-semibold text-foreground tabular-nums"
                >
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateQuantity(
                      item.variantId,
                      item.quantity + 1,
                      item.stockQuantity,
                      item.name
                    )
                  }
                  disabled={atMaxStock}
                  aria-label={`Increase quantity of ${item.name}`}
                  className="inline-flex size-11 items-center justify-center rounded-r-lg text-foreground transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40"
                >
                  <Plus aria-hidden="true" className="size-3.5" />
                </button>
              </div>
              {atMaxStock && item.stockQuantity > 1 ? (
                <p className="text-[11px] text-muted-foreground">
                  Max stock reached ({item.stockQuantity})
                </p>
              ) : item.stockQuantity === 1 ? (
                <p className="text-[11px] text-muted-foreground">
                  Unique single-unit piece
                </p>
              ) : null}
            </div>
          ) : (
            <Badge variant="outline" className="text-muted-foreground">
              {item.status === "out_of_stock" ? "Out of Stock" : "Unavailable"}
            </Badge>
          )}

          {isAvailable ? (
            <div className="text-right tabular-nums">
              <p className="text-base font-semibold text-foreground">
                {formatPrice(lineTotal, item.currency)}
              </p>
              {item.quantity > 1 ? (
                <p className="text-[11px] text-muted-foreground">
                  {formatPrice(item.effectivePrice, item.currency)} each
                </p>
              ) : hasSale ? (
                <p className="text-xs text-muted-foreground line-through">
                  {formatPrice(item.unitPrice, item.currency)}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
