import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, FileCheck2, Gem } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatInr } from "@/lib/format";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import type { ProductListItem } from "@/types/catalog";
import { Badge } from "@/components/ui/badge";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductShelf } from "@/components/home/product-shelf";

export interface ProductCollectionLayoutProps {
  products: ProductListItem[];
  variant?: "grid" | "shelf";
  shelfLabel?: string;
  preloadFirst?: boolean;
}

function HorizontalProductDuetCard({
  product,
  preload = false,
}: {
  product: ProductListItem;
  preload?: boolean;
}) {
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
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-border/90 bg-card transition-colors duration-200 hover:border-foreground/20 sm:flex-row">
      <Link
        href={`/products/${slug}`}
        aria-label={`View ${name}`}
        className="relative flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden bg-surface-warm/65 p-5 sm:aspect-square sm:w-56 md:w-64 lg:w-60 xl:w-72"
      >
        {imageUrl ? (
          <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white shadow-xs">
            <Image
              src={imageUrl}
              alt={imageAlt}
              fill
              {...imageLoadProps}
              unoptimized={!isNextOptimizedImageUrl(imageUrl)}
              sizes="(max-width: 640px) 100vw, 288px"
              className={cn(
                "object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04]",
                isOutOfStock && "opacity-75 grayscale-[20%]"
              )}
            />
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 rounded-lg bg-surface-subtle/80 text-muted-foreground">
            <Gem aria-hidden="true" className="size-8 text-accent/70" />
            <span className="text-xs font-medium">{category.name}</span>
          </div>
        )}

        {isOutOfStock ? (
          <div className="pointer-events-none absolute left-3 top-3">
            <Badge
              variant="default"
              className="bg-primary/90 text-primary-foreground"
            >
              Out of Stock
            </Badge>
          </div>
        ) : hasSale ? (
          <div className="pointer-events-none absolute left-3 top-3">
            <Badge variant="default" className="bg-accent text-accent-foreground">
              -{pricing.discountPercent}%
            </Badge>
          </div>
        ) : null}

        {hasCertificate && !isOutOfStock ? (
          <div className="pointer-events-none absolute right-3 top-3">
            <Badge
              variant="outline"
              className="border-border/80 bg-card/92 text-primary backdrop-blur-xs"
            >
              <FileCheck2 aria-hidden="true" className="text-accent" />
              With Certificate
            </Badge>
          </div>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col justify-center p-5 sm:p-6 xl:p-7">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <Link
            href={`/categories/${category.slug}`}
            className="font-medium text-accent transition-colors hover:underline"
          >
            {category.name}
          </Link>
          {productType === "variant" && availability.variantCount > 1 ? (
            <span className="tabular-nums">
              {availability.variantCount} options
            </span>
          ) : null}
        </div>

        <h3 className="mt-1.5 line-clamp-2 font-heading text-2xl font-medium leading-snug text-foreground xl:text-[1.65rem]">
          <Link
            href={`/products/${slug}`}
            className="transition-colors hover:text-accent"
          >
            {name}
          </Link>
        </h3>

        {shortDescription ? (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {shortDescription}
          </p>
        ) : null}

        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-baseline gap-2.5 tabular-nums">
            <span className="text-lg font-semibold text-foreground xl:text-xl">
              {hasPriceRange
                ? `From ${formatInr(pricing.minPrice)}`
                : formatInr(pricing.effectivePrice)}
            </span>
            {hasSale && !hasPriceRange ? (
              <span className="text-xs text-muted-foreground line-through sm:text-sm">
                {formatInr(pricing.price)}
              </span>
            ) : null}
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/70 pt-3">
            <span className="text-xs text-muted-foreground">
              {isOutOfStock
                ? "Currently unavailable"
                : pricing.gstInclusive
                  ? "Inclusive of GST"
                  : "Ready to dispatch"}
            </span>
            <Link
              href={`/products/${slug}`}
              className="inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-xs font-semibold text-primary transition-colors hover:bg-secondary/80 hover:text-accent sm:min-h-9"
            >
              <span>
                {isOutOfStock
                  ? "View Details"
                  : productType === "variant"
                    ? "Select Option"
                    : "Explore Piece"}
              </span>
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

function SingleProductSpotlight({
  product,
  preload = false,
}: {
  product: ProductListItem;
  preload?: boolean;
}) {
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
    <article className="group overflow-hidden rounded-2xl border border-border bg-card">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <Link
          href={`/products/${slug}`}
          aria-label={`View ${name}`}
          className="relative flex items-center justify-center overflow-hidden bg-surface-warm/65 p-6 sm:p-8 lg:col-span-6 lg:min-h-[420px] lg:p-10"
        >
          {imageUrl ? (
            <div className="relative aspect-square w-full max-w-[360px] overflow-hidden rounded-xl bg-white shadow-xs">
              <Image
                src={imageUrl}
                alt={imageAlt}
                fill
                {...imageLoadProps}
                unoptimized={!isNextOptimizedImageUrl(imageUrl)}
                sizes="(max-width: 1024px) 100vw, 360px"
                className={cn(
                  "object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04]",
                  isOutOfStock && "opacity-75 grayscale-[20%]"
                )}
              />
            </div>
          ) : (
            <div className="flex aspect-square w-full max-w-[360px] flex-col items-center justify-center gap-3 rounded-xl bg-surface-subtle/80 text-muted-foreground">
              <Gem aria-hidden="true" className="size-10 text-accent/70" />
              <span className="text-sm font-medium">{category.name}</span>
            </div>
          )}

          {isOutOfStock ? (
            <div className="pointer-events-none absolute left-4 top-4">
              <Badge
                variant="default"
                className="bg-primary/90 text-primary-foreground"
              >
                Out of Stock
              </Badge>
            </div>
          ) : hasSale ? (
            <div className="pointer-events-none absolute left-4 top-4">
              <Badge
                variant="default"
                className="bg-accent text-accent-foreground"
              >
                Save {pricing.discountPercent}%
              </Badge>
            </div>
          ) : null}

          {hasCertificate && !isOutOfStock ? (
            <div className="pointer-events-none absolute right-4 top-4">
              <Badge
                variant="outline"
                className="border-border/80 bg-card/92 text-primary backdrop-blur-xs"
              >
                <FileCheck2 aria-hidden="true" className="text-accent" />
                With Certificate
              </Badge>
            </div>
          ) : null}
        </Link>

        <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-6 lg:p-12">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Link
              href={`/categories/${category.slug}`}
              className="font-medium text-accent transition-colors hover:underline"
            >
              {category.name}
            </Link>
            {productType === "variant" && availability.variantCount > 1 ? (
              <span className="border-l border-border pl-2">
                {availability.variantCount} selectable options
              </span>
            ) : null}
          </div>

          <h3 className="mt-2 font-heading text-3xl font-medium leading-tight text-foreground sm:text-4xl">
            <Link
              href={`/products/${slug}`}
              className="transition-colors hover:text-accent"
            >
              {name}
            </Link>
          </h3>

          {shortDescription ? (
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              {shortDescription}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-baseline gap-3 tabular-nums">
            <span className="text-2xl font-semibold text-foreground sm:text-[1.75rem]">
              {hasPriceRange
                ? `From ${formatInr(pricing.minPrice)}`
                : formatInr(pricing.effectivePrice)}
            </span>
            {hasSale && !hasPriceRange ? (
              <span className="text-sm text-muted-foreground line-through">
                {formatInr(pricing.price)}
              </span>
            ) : null}
            <span className="text-xs text-muted-foreground">
              {isOutOfStock
                ? "Currently out of stock"
                : pricing.gstInclusive
                  ? "Inclusive of GST"
                  : "Ready to dispatch"}
            </span>
          </div>

          <div className="mt-7">
            <Link
              href={`/products/${slug}`}
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-7 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
            >
              <span>
                {isOutOfStock
                  ? "View Details"
                  : productType === "variant"
                    ? "Select Option"
                    : "Explore Piece"}
              </span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ProductCollectionLayout({
  products,
  variant = "grid",
  shelfLabel = "Products",
  preloadFirst = false,
}: ProductCollectionLayoutProps) {
  if (products.length === 0) {
    return null;
  }

  if (products.length === 1) {
    return (
      <SingleProductSpotlight product={products[0]} preload={preloadFirst} />
    );
  }

  if (products.length === 2) {
    return (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
        {products.map((product, index) => (
          <HorizontalProductDuetCard
            key={product.id}
            product={product}
            preload={preloadFirst && index === 0}
          />
        ))}
      </div>
    );
  }

  if (variant === "shelf" && products.length >= 5) {
    return <ProductShelf products={products} label={shelfLabel} />;
  }

  const gridClass =
    products.length === 3
      ? "grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      : "grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4 lg:gap-6";

  return (
    <div className={gridClass}>
      {products.map((product, index) => (
        <ProductCard
          key={product.id}
          product={product}
          preload={preloadFirst && index === 0}
        />
      ))}
    </div>
  );
}
