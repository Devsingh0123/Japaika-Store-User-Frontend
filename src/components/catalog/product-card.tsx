import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Gem, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatInr } from "@/lib/format";
import type { ProductListItem } from "@/types/catalog";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export interface ProductCardProps {
  product: ProductListItem;
  priority?: boolean;
  className?: string;
}

export function ProductCard({
  product,
  priority = false,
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

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors duration-200 hover:border-foreground/20",
        className
      )}
    >
      {/* Product Media */}
      <Link
        href={`/products/${slug}`}
        aria-label={`View ${name}`}
        className="relative block aspect-[4/4] w-full overflow-hidden border-b border-border/60 bg-white p-3 sm:p-4 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/40"
      >
        {imageUrl ? (
          <div className="relative h-full w-full">
            <Image
              src={imageUrl}
              alt={imageAlt}
              fill
              priority={priority}
              loading={priority ? "eager" : "lazy"}
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className={cn(
                "object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]",
                isOutOfStock && "opacity-75 grayscale-[20%]"
              )}
            />
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-lg bg-surface-subtle p-6 text-muted-foreground">
            <Gem aria-hidden="true" className="size-8 text-accent/70" />
            <span className="text-xs font-medium">{category.name}</span>
          </div>
        )}
      </Link>

      {/* Product Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {isOutOfStock || hasSale || hasCertificate ? (
          <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
            {isOutOfStock ? (
              <Badge variant="default">Out of Stock</Badge>
            ) : hasSale ? (
              <Badge variant="accent">Save {pricing.discountPercent}%</Badge>
            ) : null}

            {hasCertificate && !isOutOfStock ? (
              <Badge variant="success">
                <ShieldCheck aria-hidden="true" />
                Certified
              </Badge>
            ) : null}
          </div>
        ) : null}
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

        <h3 className="mt-1.5 line-clamp-2 font-heading text-xl font-semibold leading-snug text-foreground">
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

        {/* Price & Action Footer */}
        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
            {hasPriceRange ? (
              <span className="text-base font-semibold text-foreground sm:text-lg">
                From {formatInr(pricing.minPrice)}
              </span>
            ) : (
              <span className="text-base font-semibold text-foreground sm:text-lg">
                {formatInr(pricing.effectivePrice)}
              </span>
            )}

            {hasSale && !hasPriceRange ? (
              <span className="text-xs text-muted-foreground line-through sm:text-sm">
                {formatInr(pricing.price)}
              </span>
            ) : null}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/80 pt-3">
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
                "inline-flex min-h-11 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35 sm:min-h-9",
                isOutOfStock
                  ? "text-muted-foreground hover:text-foreground"
                  : "text-primary hover:bg-secondary hover:text-accent"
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
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-xl border border-border bg-card"
    >
      <Skeleton className="aspect-[4/5] w-full rounded-none" />
      <div className="space-y-3 p-4 sm:p-5">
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
