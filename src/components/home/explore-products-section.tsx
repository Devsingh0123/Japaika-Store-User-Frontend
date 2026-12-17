import {
  getInitialExploreHomepageProducts,
  getStorefrontCategories,
} from "@/lib/api/server-catalog";
import { DEFAULT_COUNTRY, type MarketCountry } from "@/lib/market";
import { ProductCardSkeleton } from "@/components/catalog/product-card";
import { ExploreProductsClient } from "@/components/home/explore-products-client";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Async Server Component preloading page 1 of the catalog and active categories
 * so "Explore All Products" renders immediately before client pagination kicks in.
 */
export async function ExploreProductsSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const [initialResult, categoriesResult] = await Promise.all([
    getInitialExploreHomepageProducts(country),
    getStorefrontCategories(country),
  ]);

  if (initialResult.isUnavailable && initialResult.items.length === 0) {
    return null;
  }

  return (
    <ExploreProductsClient
      country={country}
      categories={categoriesResult.categories}
      initialPage={{
        items: initialResult.items,
        pagination: initialResult.pagination,
      }}
      initialUnavailable={initialResult.isUnavailable}
    />
  );
}

export function ExploreProductsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <section
      aria-busy="true"
      aria-label="Loading products"
      className="border-t border-border/60 bg-surface-subtle/45 py-14 lg:py-20"
    >
      <Container>
        <div className="flex items-baseline justify-between gap-4">
          <Skeleton className="h-9 w-40" />
          <Skeleton className="h-4 w-24" />
        </div>

        <div className="mt-5 flex items-center gap-6 border-b border-border/70 pb-2.5">
          <Skeleton className="h-4 w-10" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>

        <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:mt-8 lg:grid-cols-4">
          {Array.from({ length: count }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </Container>
    </section>
  );
}
