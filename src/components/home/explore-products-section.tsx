import {
  getInitialExploreHomepageProducts,
  getStorefrontCategories,
} from "@/lib/api/server-catalog";
import { DEFAULT_COUNTRY, type MarketCountry } from "@/lib/market";
import { ExploreProductsClient } from "@/components/home/explore-products-client";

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
