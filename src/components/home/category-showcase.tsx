import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Compass } from "lucide-react";
import { getStorefrontCategories } from "@/lib/api/server-catalog";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { CategoryItem } from "@/types/catalog";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

const MAX_HOMEPAGE_CATEGORIES = 6;

function CategoryLookbookTile({
  category,
  country,
  tileClassName,
  sizes,
}: {
  category: CategoryItem;
  country: MarketCountry;
  tileClassName?: string;
  sizes: string;
}) {
  const hasImage = Boolean(category.imageUrl);

  return (
    <div className="flex h-full flex-col">
      <Link
        href={localizePath(`/categories/${category.slug}`, country)}
        aria-label={`Explore ${category.name}`}
        className={cn(
          "group relative block w-full flex-1 overflow-hidden rounded-2xl border border-border/80 bg-primary text-primary-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
          tileClassName
        )}
      >
        {hasImage && category.imageUrl ? (
          <Image
            src={category.imageUrl}
            alt={category.name}
            fill
            loading="lazy"
            unoptimized={!isNextOptimizedImageUrl(category.imageUrl)}
            sizes={sizes}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-primary p-8">
            <Image
              src={siteConfig.brandAssets.emblem}
              alt=""
              aria-hidden="true"
              width={136}
              height={136}
              loading="lazy"
              className="size-28 object-contain opacity-85 transition-transform duration-700 ease-out group-hover:scale-105 sm:size-32"
            />
          </div>
        )}

        {/* Rich Neelam-Ink Scrim */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0",
            hasImage
              ? "bg-gradient-to-t from-primary/90 via-primary/35 to-transparent"
              : "bg-gradient-to-t from-primary via-primary/40 to-transparent"
          )}
        />

        {/* Bottom-Anchored Editorial Caption */}
        <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-4 p-5 sm:p-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-gold tabular-nums">
              {category.productCount}{" "}
              {category.productCount === 1 ? "piece" : "pieces"}
            </p>
            <h3 className="font-editorial mt-1 truncate text-2xl leading-[1.12] text-primary-foreground sm:text-[1.85rem]">
              {category.name}
            </h3>
            {category.description ? (
              <p className="mt-1 line-clamp-1 max-w-md text-xs text-primary-foreground/80 sm:text-sm">
                {category.description}
              </p>
            ) : null}
          </div>

          <span
            aria-hidden="true"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-primary/45 text-primary-foreground backdrop-blur-xs transition-colors group-hover:border-gold/70 group-hover:bg-gold group-hover:text-primary"
          >
            <ArrowUpRight className="size-4" />
          </span>
        </div>
      </Link>

      {category.subcategories.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {category.subcategories.slice(0, 4).map((sub) => (
            <Link
              key={sub.id}
              href={localizePath(`/categories/${sub.slug}`, country)}
              className="inline-flex min-h-9 items-center rounded-full border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent-soft-foreground"
            >
              {sub.name}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export async function CategoryShowcase({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const { categories, isUnavailable } = await getStorefrontCategories(country);
  const visibleCategories = categories.slice(0, MAX_HOMEPAGE_CATEGORIES);

  return (
    <section
      id="collections"
      aria-labelledby="categories-heading"
      className="scroll-mt-20 py-14 lg:py-20"
    >
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2
              id="categories-heading"
              className="font-editorial text-3xl leading-[1.08] text-foreground sm:text-4xl lg:text-[2.65rem]"
            >
              Shop by Collection
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Browse active collections across gemstones, Rudraksha, bracelets,
              and traditional sacred craft.
            </p>
          </div>

          <Link
            href={localizePath("/products", country)}
            className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary transition-colors hover:text-accent sm:min-h-0 sm:self-auto"
          >
            <span>View Full Catalog</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="mt-8 lg:mt-10">
          {isUnavailable ? (
            <StatusBanner
              variant="warning"
              title="Collections are temporarily unavailable"
            >
              We could not reach the storefront catalog right now. You can still{" "}
              <Link href={localizePath("/products", country)} className="font-semibold underline">
                browse all products
              </Link>{" "}
              or refresh shortly.
            </StatusBanner>
          ) : visibleCategories.length === 0 ? (
            <EmptyState
              icon={<Compass className="size-6" />}
              title="Collections are being curated"
              description="Active storefront categories from our catalog will appear here automatically as they are published."
              action={
                <Link
                  href={localizePath("/products", country)}
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Browse All Products
                </Link>
              }
            />
          ) : visibleCategories.length === 1 ? (
            /* Grand 60/40 Horizontal Lookbook for 1 Active Category */
            <article className="group overflow-hidden rounded-2xl border border-border bg-card">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <Link
                  href={localizePath(`/categories/${visibleCategories[0].slug}`, country)}
                  aria-label={`Explore ${visibleCategories[0].name}`}
                  className="relative block aspect-[16/10] w-full overflow-hidden bg-primary lg:col-span-7 lg:aspect-auto lg:min-h-[380px]"
                >
                  {visibleCategories[0].imageUrl ? (
                    <Image
                      src={visibleCategories[0].imageUrl}
                      alt={visibleCategories[0].name}
                      fill
                      loading="lazy"
                      unoptimized={
                        !isNextOptimizedImageUrl(visibleCategories[0].imageUrl)
                      }
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full min-h-64 w-full items-center justify-center bg-primary p-10">
                      <Image
                        src={siteConfig.brandAssets.emblem}
                        alt=""
                        aria-hidden="true"
                        width={148}
                        height={148}
                        loading="lazy"
                        className="size-32 object-contain opacity-90 transition-transform duration-700 ease-out group-hover:scale-105 sm:size-36"
                      />
                    </div>
                  )}
                </Link>

                <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-5 lg:p-12">
                  <p className="text-xs font-semibold text-accent tabular-nums">
                    {visibleCategories[0].productCount}{" "}
                    {visibleCategories[0].productCount === 1
                      ? "piece available"
                      : "pieces available"}
                  </p>
                  <h3 className="font-editorial mt-2 text-3xl leading-[1.1] text-foreground sm:text-4xl">
                    <Link
                      href={localizePath(`/categories/${visibleCategories[0].slug}`, country)}
                      className="transition-colors hover:text-accent"
                    >
                      {visibleCategories[0].name}
                    </Link>
                  </h3>
                  {visibleCategories[0].description ? (
                    <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {visibleCategories[0].description}
                    </p>
                  ) : null}

                  {visibleCategories[0].subcategories.length > 0 ? (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {visibleCategories[0].subcategories.map((sub) => (
                        <Link
                          key={sub.id}
                          href={localizePath(`/categories/${sub.slug}`, country)}
                          className="inline-flex min-h-9 items-center rounded-full border border-border bg-surface-subtle px-3.5 text-xs font-medium text-foreground transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent-soft-foreground"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-7">
                    <Link
                      href={localizePath(`/categories/${visibleCategories[0].slug}`, country)}
                      className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
                    >
                      <span>Explore {visibleCategories[0].name}</span>
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ) : visibleCategories.length === 2 ? (
            /* Symmetrical 2-Column Editorial Lookbook Panels */
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
              {visibleCategories.map((category) => (
                <CategoryLookbookTile
                  key={category.id}
                  category={category}
                  country={country}
                  tileClassName="aspect-[4/3] min-h-[260px]"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              ))}
            </div>
          ) : visibleCategories.length === 3 ? (
            /* Asymmetric Editorial Magazine Bento for 3 Active Categories */
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12 lg:gap-6">
              <div className="md:col-span-2 lg:col-span-6 lg:row-span-2">
                <CategoryLookbookTile
                  category={visibleCategories[0]}
                  country={country}
                  tileClassName="aspect-[16/10] min-h-[280px] lg:aspect-auto lg:min-h-[500px]"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              <div className="lg:col-span-6">
                <CategoryLookbookTile
                  category={visibleCategories[1]}
                  country={country}
                  tileClassName="aspect-[16/10] min-h-[230px] lg:aspect-auto lg:min-h-[238px]"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              <div className="lg:col-span-6">
                <CategoryLookbookTile
                  category={visibleCategories[2]}
                  country={country}
                  tileClassName="aspect-[16/10] min-h-[230px] lg:aspect-auto lg:min-h-[238px]"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
            </div>
          ) : (
            /* Balanced 2-Col (4 items) or 3-Col (5-6 items) Full-Bleed Gallery */
            <div
              className={cn(
                "grid grid-cols-1 gap-5 sm:grid-cols-2 lg:gap-6",
                visibleCategories.length >= 5 && "lg:grid-cols-3"
              )}
            >
              {visibleCategories.map((category) => (
                <CategoryLookbookTile
                  key={category.id}
                  category={category}
                  country={country}
                  tileClassName="aspect-[4/3] min-h-[240px]"
                  sizes={
                    visibleCategories.length >= 5
                      ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      : "(max-width: 640px) 100vw, 50vw"
                  }
                />
              ))}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}

export function CategoryShowcaseSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading collections"
      className="py-14 lg:py-20"
    >
      <Container>
        <div className="space-y-2">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="aspect-[4/3] w-full rounded-2xl" />
          ))}
        </div>
      </Container>
    </section>
  );
}
