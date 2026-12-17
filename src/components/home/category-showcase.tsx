import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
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

function CategoryGalleryCard({
  category,
  country,
  sizes,
  className,
}: {
  category: CategoryItem;
  country: MarketCountry;
  sizes: string;
  className?: string;
}) {
  const categoryHref = localizePath(`/categories/${category.slug}`, country);

  return (
    <Link
      href={categoryHref}
      aria-label={`Explore ${category.name}`}
      className={cn(
        "group relative block aspect-square w-full overflow-hidden rounded-2xl bg-surface-warm ring-1 ring-inset ring-black/[0.05] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        className
      )}
    >
      {category.mobileImageUrl ? (
        <Image
          src={category.mobileImageUrl}
          alt={category.name}
          fill
          loading="lazy"
          unoptimized={!isNextOptimizedImageUrl(category.mobileImageUrl)}
          sizes={sizes}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="relative flex h-full w-full items-center justify-center bg-surface-warm p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4 rounded-xl border border-accent/20"
          />
          <Image
            src={siteConfig.brandAssets.emblem}
            alt=""
            aria-hidden="true"
            width={112}
            height={112}
            loading="lazy"
            className="size-24 object-contain opacity-80 transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </div>
      )}

      {/* Clean Bottom Vignette Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#121822]/78 via-[#121822]/22 to-transparent"
      />

      {/* Crisp Ivory Serif Title & Circular Arrow Action */}
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-6">
        <h3 className="font-editorial text-[1.7rem] leading-none tracking-[-0.01em] text-white sm:text-[2rem]">
          {category.name}
        </h3>

        <span
          aria-hidden="true"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-sm transition-all duration-300 group-hover:border-white group-hover:bg-white group-hover:text-primary"
        >
          <ArrowRight className="size-4" />
        </span>
      </div>
    </Link>
  );
}

export async function CategoryShowcase({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const { categories, isUnavailable } = await getStorefrontCategories(country);
  const visibleCategories = categories.slice(0, MAX_HOMEPAGE_CATEGORIES);

  const desktopGridClass =
    visibleCategories.length === 2
      ? "sm:grid-cols-2 lg:max-w-4xl lg:mx-auto"
      : visibleCategories.length === 3
        ? "sm:grid-cols-2 lg:grid-cols-3"
        : visibleCategories.length === 4
          ? "sm:grid-cols-2 lg:grid-cols-4"
          : "sm:grid-cols-2 lg:grid-cols-3";

  const cardSizes =
    visibleCategories.length === 4
      ? "(max-width: 640px) 76vw, (max-width: 1024px) 46vw, 23vw"
      : "(max-width: 640px) 76vw, (max-width: 1024px) 46vw, 31vw";

  return (
    <section
      id="collections"
      aria-labelledby="categories-heading"
      className="scroll-mt-20 border-y border-border/60 bg-surface-subtle/50 py-14 lg:py-20"
    >
      <Container>
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="categories-heading"
            className="font-editorial text-[2rem] leading-[1.08] tracking-[-0.015em] text-foreground sm:text-[2.4rem]"
          >
            Shop by Collection
          </h2>

          <Link
            href={localizePath("/products", country)}
            className="group inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>View all</span>
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </Container>

      <div className="mt-7 lg:mt-9">
        {isUnavailable ? (
          <Container>
            <StatusBanner
              variant="warning"
              title="Collections are temporarily unavailable"
            >
              We could not reach the storefront catalog right now. You can still{" "}
              <Link
                href={localizePath("/products", country)}
                className="font-semibold underline"
              >
                browse all products
              </Link>{" "}
              or refresh shortly.
            </StatusBanner>
          </Container>
        ) : visibleCategories.length === 0 ? (
          <Container>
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
          </Container>
        ) : visibleCategories.length === 1 ? (
          <Container>
            <article className="group mx-auto max-w-4xl overflow-hidden rounded-2xl border border-border/70 bg-card">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <Link
                  href={localizePath(
                    `/categories/${visibleCategories[0].slug}`,
                    country
                  )}
                  aria-label={`Explore ${visibleCategories[0].name}`}
                  className="relative block aspect-square w-full overflow-hidden bg-surface-warm lg:col-span-5"
                >
                  {visibleCategories[0].mobileImageUrl ? (
                    <Image
                      src={visibleCategories[0].mobileImageUrl}
                      alt={visibleCategories[0].name}
                      fill
                      loading="lazy"
                      unoptimized={
                        !isNextOptimizedImageUrl(
                          visibleCategories[0].mobileImageUrl
                        )
                      }
                      sizes="(max-width: 1024px) 100vw, 40vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-surface-warm p-10">
                      <Image
                        src={siteConfig.brandAssets.emblem}
                        alt=""
                        aria-hidden="true"
                        width={128}
                        height={128}
                        loading="lazy"
                        className="size-28 object-contain opacity-85"
                      />
                    </div>
                  )}
                </Link>

                <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7">
                  <h3 className="font-editorial text-3xl leading-[1.08] text-foreground sm:text-4xl">
                    <Link
                      href={localizePath(
                        `/categories/${visibleCategories[0].slug}`,
                        country
                      )}
                      className="transition-colors hover:text-accent"
                    >
                      {visibleCategories[0].name}
                    </Link>
                  </h3>

                  <div className="mt-6">
                    <Link
                      href={localizePath(
                        `/categories/${visibleCategories[0].slug}`,
                        country
                      )}
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
                    >
                      <span>Explore {visibleCategories[0].name}</span>
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          </Container>
        ) : (
          <div
            className={cn(
              "no-scrollbar mx-auto flex w-full max-w-[1440px] snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:grid sm:gap-6 sm:overflow-visible sm:px-6 sm:pb-0 lg:px-10",
              desktopGridClass
            )}
          >
            {visibleCategories.map((category) => (
              <CategoryGalleryCard
                key={category.id}
                category={category}
                country={country}
                sizes={cardSizes}
                className="w-[76%] shrink-0 snap-start sm:w-auto sm:shrink"
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function CategoryShowcaseSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading collections"
      className="border-y border-border/60 bg-surface-subtle/50 py-14 lg:py-20"
    >
      <Container>
        <div className="flex items-baseline justify-between gap-4">
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-4 w-16" />
        </div>
      </Container>
      <div className="mt-7 lg:mt-9">
        <div className="mx-auto flex w-full max-w-[1440px] gap-4 overflow-hidden px-4 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-6 lg:grid-cols-3 lg:px-10">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton
              key={index}
              className="aspect-square w-[76%] shrink-0 rounded-2xl sm:w-full sm:shrink"
            />
          ))}
        </div>
      </div>
    </section>
  );
}
