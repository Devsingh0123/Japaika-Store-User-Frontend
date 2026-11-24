import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, FileCheck2, Gem } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatInr } from "@/lib/format";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import type { ProductListItem } from "@/types/catalog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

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
  const {
    name,
    slug,
    shortDescription,
    productType,
    category,
    primaryMedia,
    pricing,
    availability,
    hasCertificate,
  } = product;

  const isOutOfStock = availability.isOutOfStock || !availability.isPurchasable;
  const hasSale =
    pricing.salePrice !== null &&
    Number(pricing.salePrice) < Number(pricing.price) &&
    pricing.discountPercent > 0;
  const hasPriceRange =
    productType === "variant" &&
    Number(pricing.minPrice) < Number(pricing.maxPrice);

  const imageUrl =
    primaryMedia?.mediaType === "video"
      ? primaryMedia.thumbnailUrl
      : primaryMedia?.mediaUrl;
  const imageAlt = primaryMedia?.altText?.trim() || name;
  const imageLoadProps = preload
    ? { preload: true as const }
    : { loading: "lazy" as const };

  return (
    <article className={cn("group relative flex flex-col", className)}>
      {/* Studio Portrait Frame */}
      <div className="relative overflow-hidden rounded-xl border border-border/85 bg-surface-warm/70 transition-colors duration-200 group-hover:border-foreground/20">
        <Link
          href={`/products/${slug}`}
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

        {/* Top-Corner Floating Status & Certification Seals (max 2) */}
        {isOutOfStock ? (
          <div className="pointer-events-none absolute left-3 top-3 z-10">
            <Badge
              variant="default"
              className="bg-primary/90 text-primary-foreground backdrop-blur-xs"
            >
              Out of Stock
            </Badge>
          </div>
        ) : hasSale ? (
          <div className="pointer-events-none absolute left-3 top-3 z-10">
            <Badge
              variant="default"
              className="bg-accent text-accent-foreground"
            >
              -{pricing.discountPercent}%
            </Badge>
          </div>
        ) : null}

        {hasCertificate && !isOutOfStock ? (
          <div className="pointer-events-none absolute right-3 top-3 z-10">
            <Badge
              variant="outline"
              className="border-border/80 bg-card/92 text-primary backdrop-blur-xs"
            >
              <FileCheck2 aria-hidden="true" className="text-accent" />
              <span>
                <span className="hidden sm:inline">With </span>Certificate
              </span>
            </Badge>
          </div>
        ) : null}
      </div>

      {/* Aligned Editorial Metadata Body */}
      <div className="flex flex-1 flex-col pt-3.5 sm:pt-4">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <Link
            href={`/categories/${category.slug}`}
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
            href={`/products/${slug}`}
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
            {hasPriceRange ? (
              <span className="text-base font-semibold text-foreground sm:text-[1.0625rem]">
                From {formatInr(pricing.minPrice)}
              </span>
            ) : (
              <span className="text-base font-semibold text-foreground sm:text-[1.0625rem]">
                {formatInr(pricing.effectivePrice)}
              </span>
            )}

            {hasSale && !hasPriceRange ? (
              <span className="text-xs text-muted-foreground line-through sm:text-sm">
                {formatInr(pricing.price)}
              </span>
            ) : null}
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">
              {isOutOfStock
                ? "Currently unavailable"
                : pricing.gstInclusive
                  ? "Inclusive of GST"
                  : "Ready to dispatch"}
            </span>

            <Link
              href={`/products/${slug}`}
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
