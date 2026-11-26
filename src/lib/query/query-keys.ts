import type { MarketCountry } from "@/lib/market";
import type { ProductsQueryParams } from "@/types/catalog";

export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => [...queryKeys.auth.all, "me"] as const,
  },
  catalog: {
    all: ["catalog"] as const,
    categories: (country: MarketCountry) =>
      [...queryKeys.catalog.all, "categories", country] as const,
    categoryBySlug: (country: MarketCountry, slug: string) =>
      [...queryKeys.catalog.all, "category", country, slug] as const,
    products: (params: ProductsQueryParams) =>
      [...queryKeys.catalog.all, "products", params] as const,
    productBySlug: (country: MarketCountry, slug: string) =>
      [...queryKeys.catalog.all, "product", country, slug] as const,
  },
} as const;
