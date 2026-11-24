import type { BannersQueryParams } from "@/types/banner";
import type { ProductsQueryParams } from "@/types/catalog";

/**
 * Centralized TanStack Query key factory.
 * Guarantees consistent cache invalidation across modules without string typos.
 */
export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => [...queryKeys.auth.all, "me"] as const,
  },
  categories: {
    all: ["categories"] as const,
    list: (includeEmpty = true) =>
      [...queryKeys.categories.all, "list", { includeEmpty }] as const,
    detail: (slug: string) =>
      [...queryKeys.categories.all, "detail", slug] as const,
  },
  products: {
    all: ["products"] as const,
    list: (params: ProductsQueryParams = {}) =>
      [...queryKeys.products.all, "list", params] as const,
    detail: (slug: string) =>
      [...queryKeys.products.all, "detail", slug] as const,
  },
  banners: {
    all: ["banners"] as const,
    list: (params: BannersQueryParams = {}) =>
      [...queryKeys.banners.all, "list", params] as const,
  },
} as const;
