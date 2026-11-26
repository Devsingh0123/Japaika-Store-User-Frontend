import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, FileCheck2, Gem } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/format";
import {
  getProductCardViewModel,
  isNextOptimizedImageUrl,
} from "@/lib/homepage";
import { localizePath } from "@/lib/market";
import type { ProductListItem } from "@/types/catalog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { WishlistToggleButton } from "@/components/wishlist/wishlist-toggle-button";

const BADGE_WRAPPER_CLASSES = {
  sm: "inset-x-3 top-3 gap-2",
  "sm-compact": "inset-x-2.5 top-2.5 gap-1 sm:inset-x-3 sm:top-3 sm:gap-2",
  md: "inset-x-4 top-4 gap-2",
} as const;

export interface ProductCardBadgesProps {
  isOutOfStock: boolean;
  hasSale: boolean;
  discountPercent: number;
  showCertificateBadge: boolean;
  compactCertificate?: boolean;
  discountPrefix?: string;
  inset?: "sm" | "md";
}

export function ProductCardBadges({
  isOutOfStock,
  hasSale,
  discountPercent,
  showCertificateBadge,
  compactCertificate = false,
  discountPrefix = "-",
  inset = "sm",
}: ProductCardBadgesProps) {
  const hasLeftBadge = isOutOfStock || hasSale;
  if (!hasLeftBadge && !showCertificateBadge) {
    return null;
  }

  const wrapperClasses =
    inset === "sm" && compactCertificate
      ? BADGE_WRAPPER_CLASSES["sm-compact"]
      : BADGE_WRAPPER_CLASSES[inset];
  const compactBadgeSizing = compactCertificate
    ? "gap-1 px-1.5 py-0.5 text-[10px] [&_svg]:size-3 sm:gap-1.5 sm:px-2.5 sm:text-xs sm:[&_svg]:size-3.5"
    : undefined;

  return (
    <div
      className={cn(
        "pointer-events-none absolute z-10 flex flex-wrap items-start",
        wrapperClasses,
        hasLeftBadge ? "justify-between" : "justify-end"
      )}
    >
      {isOutOfStock ? (
        <Badge
          variant="default"
          className={cn(
            "bg-primary/90 text-primary-foreground backdrop-blur-xs",
            compactBadgeSizing
          )}
        >
          Out of Stock
        </Badge>
      ) : hasSale ? (
        <Badge
          variant="default"
          className={cn("bg-accent text-accent-foreground", compactBadgeSizing)}
        >
          {discountPrefix}
          {discountPercent}%
        </Badge>
      ) : null}

      {showCertificateBadge ? (
        <Badge
          variant="outline"
          className={cn(
            "border-border/80 bg-card/92 text-primary backdrop-blur-xs",
            compactBadgeSizing
          )}
        >
          <FileCheck2 aria-hidden="true" className="text-accent" />
          {compactCertificate ? (
            <span>
              <span className="hidden sm:inline">With </span>Certificate
            </span>
          ) : (
            "With Certificate"
          )}
        </Badge>
      ) : null}
    </div>
  );
}

export interface ProductCardProps {
  product: ProductListItem;
  preload?: boolean;
  className?: string;
}

export function ProductCard({
  product,
  preload = false,
  className,
}: ProductCardProps) {
  const { name, slug, shortDescription, productType, category, pricing, availability } =
    product;
  const {
    isOutOfStock,
    hasSale,
    hasPriceRange,
    imageUrl,
    imageAlt,
    showCertificateBadge,
    statusNote,
  } = getProductCardViewModel(product);

  const imageLoadProps = preload
    ? { preload: true as const }
    : { loading: "lazy" as const };

  const productHref = localizePath(`/products/${slug}`, pricing.country);
  const categoryHref = localizePath(`/categories/${category.slug}`, pricing.country);

  return (
    <article className={cn("group relative flex flex-col", className)}>
      {/* Studio Portrait Frame */}
      <div className="relative overflow-hidden rounded-xl border border-border/85 bg-surface-warm/70 transition-colors duration-200 group-hover:border-foreground/20">
        <Link
          href={productHref}
          aria-label={`View ${name}`}
          className="relative block aspect-square w-full overflow-hidden p-3 sm:p-4 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/40"
        >
          {imageUrl ? (
            <div className="relative h-full w-full overflow-hidden rounded-lg bg-white">
              <Image
                src={imageUrl}
                alt={imageAlt}
                fill
                {...imageLoadProps}
                unoptimized={!isNextOptimizedImageUrl(imageUrl)}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className={cn(
                  "object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04]",
                  isOutOfStock && "opacity-75 grayscale-[20%]"
                )}
              />
            </div>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-lg bg-surface-subtle/80 p-6 text-muted-foreground">
              <Gem aria-hidden="true" className="size-8 text-accent/70" />
              <span className="text-xs font-medium">{category.name}</span>
            </div>
          )}
        </Link>

        <ProductCardBadges
          isOutOfStock={isOutOfStock}
          hasSale={hasSale}
          discountPercent={pricing.discountPercent}
          showCertificateBadge={showCertificateBadge}
          compactCertificate
        />

        <WishlistToggleButton
          variant="card"
          country={pricing.country}
          productId={product.id}
          slug={slug}
          productName={name}
        />
      </div>

      {/* Aligned Editorial Metadata Body */}
      <div className="flex flex-1 flex-col pt-3.5 sm:pt-4">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <Link
            href={categoryHref}
            className="truncate transition-colors hover:text-accent"
          >
            {category.name}
          </Link>
          {productType === "variant" && availability.variantCount > 1 ? (
            <span className="shrink-0 tabular-nums">
              {availability.variantCount} options
            </span>
          ) : null}
        </div>

        <h3 className="mt-1 line-clamp-2 font-heading text-lg font-medium leading-snug text-foreground sm:text-[1.35rem]">
          <Link
            href={productHref}
            className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:underline"
          >
            {name}
          </Link>
        </h3>

        {shortDescription ? (
          <p className="mt-1 line-clamp-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {shortDescription}
          </p>
        ) : null}

        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
            <span className="text-base font-semibold text-foreground sm:text-[1.0625rem]">
              {hasPriceRange
                ? `From ${formatPrice(pricing.minPrice, pricing.currency)}`
                : formatPrice(pricing.effectivePrice, pricing.currency)}
            </span>

            {hasSale && !hasPriceRange ? (
              <span className="text-xs text-muted-foreground line-through sm:text-sm">
                {formatPrice(pricing.price, pricing.currency)}
              </span>
            ) : null}
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">
              {statusNote}
            </span>

            <Link
              href={productHref}
              className={cn(
                "inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35 sm:min-h-9",
                isOutOfStock
                  ? "text-muted-foreground hover:text-foreground"
                  : "text-primary hover:bg-secondary/80 hover:text-accent"
              )}
            >
              <span>
                {isOutOfStock
                  ? "View Details"
                  : productType === "variant"
                    ? "Select Option"
                    : "Explore"}
              </span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col">
      <Skeleton className="aspect-square w-full rounded-xl" />
      <div className="space-y-2.5 pt-3.5 sm:pt-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-3.5 w-3/4" />
        <div className="pt-2">
          <Skeleton className="h-5 w-24" />
        </div>
      </div>
    </div>
  );
}
