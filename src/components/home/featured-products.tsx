import Link from "next/link";
import { ArrowRight, Gem } from "lucide-react";
import {
  getFeaturedHomepageProducts,
  getNewestHomepageProducts,
} from "@/lib/api/server-catalog";
import { selectHomepageProductSets } from "@/lib/homepage";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { cn } from "@/lib/utils";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/catalog/product-card";

export async function FeaturedProductsSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const [featuredResult, newestResult] = await Promise.all([
    getFeaturedHomepageProducts(country),
    getNewestHomepageProducts(country),
  ]);

  const { primaryProducts, isUsingNewestFallback } = selectHomepageProductSets(
    featuredResult.items,
    newestResult.items
  );

  const catalogUnavailable =
    primaryProducts.length === 0 &&
    featuredResult.isUnavailable &&
    newestResult.isUnavailable;

  const heading = isUsingNewestFallback
    ? "Curated Collection"
    : "Featured Collection";
  const ctaHref = isUsingNewestFallback
    ? localizePath("/products", country)
    : localizePath("/products?featured=true&sort=featured", country);

  const gridClass =
    "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4";

  return (
    <section
      id="featured-collection"
      aria-labelledby="featured-products-heading"
      className="scroll-mt-20 border-y border-border/60 bg-surface-subtle/45 py-14 lg:py-20"
    >
      <Container>
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="featured-products-heading"
            className="font-editorial text-[2rem] leading-[1.08] tracking-[-0.015em] text-foreground sm:text-[2.4rem]"
          >
            {heading}
          </h2>

          <Link
            href={ctaHref}
            className="group inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>View all</span>
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        <div className="mt-7 lg:mt-9">
          {catalogUnavailable ? (
            <StatusBanner
              variant="warning"
              title="Featured catalog is temporarily unavailable"
            >
              We could not load live products from the store service right now.
              Please try refreshing in a moment.
            </StatusBanner>
          ) : primaryProducts.length === 0 ? (
            <EmptyState
              icon={<Gem className="size-6" />}
              title="New pieces arriving shortly"
              description="Published gemstones, Rudraksha, and ritual essentials will appear here automatically as soon as they go live in the catalog."
              action={
                <Link
                  href="#japaika-standard"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary"
                >
                  Read The Japaika Standard
                </Link>
              }
            />
          ) : (
            <div className={cn(gridClass)}>
              {primaryProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </Container>
    </section>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <section
      aria-busy="true"
      aria-label="Loading products"
      className="border-y border-border/60 bg-surface-subtle/45 py-14 lg:py-20"
    >
      <Container>
        <div className="flex items-baseline justify-between gap-4">
          <Skeleton className="h-9 w-52" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:mt-9 lg:grid-cols-4">
          {Array.from({ length: count }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </Container>
    </section>
  );
}
