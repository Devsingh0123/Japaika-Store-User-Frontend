import "server-only";
import { cache } from "react";
import { serverEnv } from "@/lib/env.server";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { ApiSuccessResponse } from "@/types/api";
import type {
  CategoriesListData,
  CategoryItem,
  PaginatedProductsData,
  PaginationMeta,
  ProductListItem,
  ProductsQueryParams,
} from "@/types/catalog";

export interface StorefrontCategoriesResult {
  categories: CategoryItem[];
  isUnavailable: boolean;
}

export interface StorefrontProductsResult {
  items: ProductListItem[];
  pagination: PaginationMeta;
  isUnavailable: boolean;
}

const EMPTY_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 8,
  totalItems: 0,
  totalPages: 0,
};

/**
 * Server Component helper for fetching active storefront categories from user-backend.
 *
 * Caching & Deduplication:
 * - React `cache()` deduplicates calls shared across Header, Homepage, and Footer in one render.
 * - Next.js `revalidate: 300` caches shared public category structure for 5 minutes.
 */
export const getStorefrontCategories = cache(
  async (): Promise<StorefrontCategoriesResult> => {
    try {
      const response = await fetch(
        `${serverEnv.apiUrl}${API_ENDPOINTS.catalog.categories}?includeEmpty=true`,
        {
          method: "GET",
          headers: {
            Accept: "application/json",
          },
          next: {
            revalidate: 300,
            tags: ["categories"],
          },
          signal: AbortSignal.timeout(2500),
        }
      );

      if (!response.ok) {
        return { categories: [], isUnavailable: true };
      }

      const payload =
        (await response.json()) as Partial<ApiSuccessResponse<CategoriesListData>>;

      if (!payload?.success || !Array.isArray(payload.data?.items)) {
        return { categories: [], isUnavailable: true };
      }

      return {
        categories: payload.data.items,
        isUnavailable: false,
      };
    } catch {
      return { categories: [], isUnavailable: true };
    }
  }
);

function buildProductsQueryString(params: ProductsQueryParams): string {
  const searchParams = new URLSearchParams();

  if (params.page !== undefined) searchParams.set("page", String(params.page));
  if (params.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }
  if (params.search) searchParams.set("search", params.search);
  if (params.q) searchParams.set("q", params.q);
  if (params.category) searchParams.set("category", params.category);
  if (params.categoryId) searchParams.set("categoryId", params.categoryId);
  if (params.productType) searchParams.set("productType", params.productType);
  if (params.featured !== undefined) {
    searchParams.set("featured", params.featured ? "true" : "false");
  }
  if (params.inStock !== undefined) {
    searchParams.set("inStock", params.inStock ? "true" : "false");
  }
  if (params.onSale !== undefined) {
    searchParams.set("onSale", params.onSale ? "true" : "false");
  }
  if (params.minPrice !== undefined) {
    searchParams.set("minPrice", String(params.minPrice));
  }
  if (params.maxPrice !== undefined) {
    searchParams.set("maxPrice", String(params.maxPrice));
  }
  if (params.sort) searchParams.set("sort", params.sort);

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

/**
 * Server Component helper for fetching live storefront products (`GET /api/v1/products`).
 *
 * Caching Policy:
 * - Uses `cache: "no-store"` to guarantee fresh pricing, sale discounts, and stock availability
 *   (especially critical for unique single-unit natural gemstones).
 */
export async function getStorefrontProducts(
  params: ProductsQueryParams = {}
): Promise<StorefrontProductsResult> {
  const queryString = buildProductsQueryString(params);

  try {
    const response = await fetch(
      `${serverEnv.apiUrl}${API_ENDPOINTS.catalog.products}${queryString}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      }
    );

    if (!response.ok) {
      return {
        items: [],
        pagination: EMPTY_PAGINATION,
        isUnavailable: true,
      };
    }

    const payload =
      (await response.json()) as Partial<
        ApiSuccessResponse<PaginatedProductsData>
      >;

    if (!payload?.success || !Array.isArray(payload.data?.items)) {
      return {
        items: [],
        pagination: EMPTY_PAGINATION,
        isUnavailable: true,
      };
    }

    return {
      items: payload.data.items,
      pagination: payload.data.pagination ?? EMPTY_PAGINATION,
      isUnavailable: false,
    };
  } catch {
    return {
      items: [],
      pagination: EMPTY_PAGINATION,
      isUnavailable: true,
    };
  }
}

/**
 * Request-deduplicated featured & newest homepage product queries so Hero and sections
 * can reuse live results without redundant backend round-trips in one render.
 */
export const getFeaturedHomepageProducts = cache(async () =>
  getStorefrontProducts({ featured: true, sort: "featured", limit: 8 })
);

export const getNewestHomepageProducts = cache(async () =>
  getStorefrontProducts({ sort: "newest", limit: 8 })
);
