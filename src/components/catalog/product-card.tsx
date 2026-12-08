import Image from "next/image";
import Link from "next/link";
import { Gem, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/format";
import {
  getProductCardViewModel,
  isNextOptimizedImageUrl,
} from "@/lib/homepage";
import { localizePath } from "@/lib/market";
import type { ProductListItem } from "@/types/catalog";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCardAction } from "@/components/catalog/product-card-action";
import { WishlistToggleButton } from "@/components/wishlist/wishlist-toggle-button";

const BADGE_INSET_CLASSES = {
  sm: "top-2.5 left-2.5 sm:top-3 sm:left-3",
  md: "top-4 left-4",
} as const;

export interface ProductCardBadgesProps {
  isOutOfStock: boolean;
  hasSale: boolean;
  discountPercent: number;
  showBestSellerBadge?: boolean;
  discountPrefix?: string;
  inset?: "sm" | "md";
}

export function ProductCardBadges({
  isOutOfStock,
  hasSale,
  discountPercent,
  showBestSellerBadge = false,
  discountPrefix = "-",
  inset = "sm",
}: ProductCardBadgesProps) {
  const hasBadge = isOutOfStock || hasSale || showBestSellerBadge;
  if (!hasBadge) {
    return null;
  }

  return (
    <div
      className={cn(
        "pointer-events-none absolute z-10 flex items-start pr-11",
        BADGE_INSET_CLASSES[inset]
      )}
    >
      {isOutOfStock ? (
        <span className="inline-flex items-center rounded-md bg-primary/85 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-primary-foreground backdrop-blur-sm">
          Sold Out
        </span>
      ) : hasSale ? (
        <span className="inline-flex items-center rounded-md bg-white/92 px-2 py-0.5 text-[10px] font-semibold tracking-[0.03em] text-accent backdrop-blur-sm">
          {discountPrefix}
          {discountPercent}%
        </span>
      ) : showBestSellerBadge ? (
        <span className="inline-flex items-center rounded-md bg-primary/88 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-gold backdrop-blur-sm">
          Best Seller
        </span>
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
  const { name, slug, productType, category, pricing, availability } = product;
  const {
    isOutOfStock,
    hasSale,
    hasPriceRange,
    imageUrl,
    imageAlt,
    showBestSellerBadge,
  } = getProductCardViewModel(product);

  const imageLoadProps = preload
    ? { preload: true as const }
    : { loading: "lazy" as const };

  const productHref = localizePath(`/products/${slug}`, pricing.country);

  return (
    <article
      className={cn(
        "group relative flex h-full w-full min-w-0 flex-col",
        className
      )}
    >
      {/* Editorial Full-Bleed Square Studio Image Frame (1:1) */}
      <div className="relative aspect-square w-full shrink-0 overflow-hidden rounded-xl bg-surface-warm/70 ring-1 ring-inset ring-black/[0.045]">
        <Link
          href={productHref}
          aria-label={`View ${name}`}
          className="relative block h-full w-full focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/40"
        >
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={imageAlt}
              fill
              {...imageLoadProps}
              unoptimized={!isNextOptimizedImageUrl(imageUrl)}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={cn(
                "object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]",
                isOutOfStock && "opacity-70 grayscale-[20%]"
              )}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-subtle p-6 text-muted-foreground">
              <Gem aria-hidden="true" className="size-7 text-accent/65" />
              <span className="text-xs font-medium">{category.name}</span>
            </div>
          )}
        </Link>

        <ProductCardBadges
          isOutOfStock={isOutOfStock}
          hasSale={hasSale}
          discountPercent={pricing.discountPercent}
          showBestSellerBadge={showBestSellerBadge}
        />

        <WishlistToggleButton
          variant="card"
          country={pricing.country}
          productId={product.id}
          slug={slug}
          productName={name}
        />
      </div>

      {/* Minimal Typography-Led Details & Quiet Action */}
      <div className="flex min-w-0 flex-1 flex-col pt-3.5">
        <h3 className="line-clamp-2 min-h-[2.45rem] text-[13.5px] font-medium leading-[1.38] tracking-[-0.01em] text-foreground sm:min-h-[2.65rem] sm:text-[15px]">
          <Link
            href={productHref}
            className="transition-colors hover:text-accent focus-visible:outline-none focus-visible:underline"
          >
            {name}
          </Link>
        </h3>

        {product.ratingSummary && product.ratingSummary.totalReviews > 0 ? (
          <div className="mt-1 inline-flex items-center gap-1 text-xs tabular-nums">
            <Star
              aria-hidden="true"
              className="size-3.5 fill-accent text-accent"
            />
            <span className="font-semibold text-foreground">
              {product.ratingSummary.averageRating.toFixed(1)}
            </span>
            <span className="text-muted-foreground">
              ({product.ratingSummary.totalReviews})
            </span>
          </div>
        ) : null}

        <div className="mt-1.5 flex min-h-5 items-baseline justify-between gap-2 overflow-hidden tabular-nums">
          <div className="flex min-w-0 items-baseline gap-2">
            <span className="truncate text-[14.5px] font-semibold tracking-tight text-foreground sm:text-[15px]">
              {hasPriceRange
                ? `From ${formatPrice(pricing.minPrice, pricing.currency)}`
                : formatPrice(pricing.effectivePrice, pricing.currency)}
            </span>

            {hasSale && !hasPriceRange ? (
              <span className="shrink-0 text-xs font-normal text-muted-foreground/75 line-through">
                {formatPrice(pricing.price, pricing.currency)}
              </span>
            ) : null}
          </div>

          {productType === "variant" && availability.variantCount > 1 ? (
            <span className="shrink-0 text-[11px] font-normal text-muted-foreground">
              {availability.variantCount} options
            </span>
          ) : null}
        </div>

        <div className="mt-auto pt-3">
          <ProductCardAction product={product} isOutOfStock={isOutOfStock} />
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex h-full w-full flex-col">
      <Skeleton className="aspect-square w-full rounded-xl" />
      <div className="flex flex-1 flex-col pt-3.5">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/5" />
        </div>
        <Skeleton className="mt-2 h-4 w-24" />
        <Skeleton className="mt-3.5 h-9 w-full rounded-lg sm:h-10" />
      </div>
    </div>
  );
}
