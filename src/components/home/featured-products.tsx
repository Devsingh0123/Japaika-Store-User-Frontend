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
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";
import { ProductCardSkeleton } from "@/components/catalog/product-card";
import { ProductCollectionLayout } from "@/components/home/product-collection-layout";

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
  const subtitle = isUsingNewestFallback
    ? "Recently published gemstones, Rudraksha, bracelets, and sacred craft available now."
    : "Selected gemstones, Rudraksha, and sacred pieces highlighted from our collection.";

  return (
    <section
      id="featured-collection"
      aria-labelledby="featured-products-heading"
      className="scroll-mt-20 border-t border-border bg-surface-subtle/55 py-14 lg:py-20"
    >
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2
              id="featured-products-heading"
              className="font-editorial text-3xl leading-[1.08] text-foreground sm:text-4xl lg:text-[2.65rem]"
            >
              {heading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {subtitle}
            </p>
          </div>

          <Link
            href={localizePath("/products", country)}
            className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary transition-colors hover:text-accent sm:min-h-0 sm:self-auto"
          >
            <span>Explore All Products</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="mt-8 lg:mt-10">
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
            <ProductCollectionLayout
              products={primaryProducts}
              variant="grid"
            />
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
      className="border-t border-border bg-surface-subtle/55 py-14 lg:py-20"
    >
      <Container>
        <div className="space-y-2">
          <Skeleton className="h-9 w-60" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4 lg:gap-6">
          {Array.from({ length: count }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </Container>
    </section>
  );
}
