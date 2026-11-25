import "server-only";
import { cache } from "react";
import { buildQueryString } from "@/lib/api/client";
import { serverEnv } from "@/lib/env.server";
import type { ApiSuccessResponse } from "@/types/api";
import type {
  BannerItem,
  BannersListData,
  BannersQueryParams,
} from "@/types/banner";
import type {
  CategoriesListData,
  CategoryDetail,
  CategoryDetailData,
  CategoryItem,
  PaginatedProductsData,
  PaginationMeta,
  ProductDetail,
  ProductDetailData,
  ProductListItem,
  ProductsQueryParams,
} from "@/types/catalog";

export interface StorefrontCategoriesResult {
  categories: CategoryItem[];
  isUnavailable: boolean;
}

export interface StorefrontCategoryDetailResult {
  category: CategoryDetail | null;
  isNotFound: boolean;
  isUnavailable: boolean;
}

export interface StorefrontProductDetailResult {
  product: ProductDetail | null;
  isNotFound: boolean;
  isUnavailable: boolean;
}

export interface StorefrontProductsResult {
  items: ProductListItem[];
  pagination: PaginationMeta;
  isUnavailable: boolean;
}

export interface StorefrontBannersResult {
  items: BannerItem[];
  isUnavailable: boolean;
}

const EMPTY_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 8,
  totalItems: 0,
  totalPages: 0,
};

async function fetchStorefrontJson<T>(
  path: string,
  init: RequestInit & { next?: { revalidate?: number; tags?: string[] } },
  timeoutMs = 3000
): Promise<T | null> {
  try {
    const response = await fetch(`${serverEnv.apiUrl}${path}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      ...init,
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as Partial<ApiSuccessResponse<T>>;
    if (!payload?.success || payload.data === undefined) {
      return null;
    }

    return payload.data;
  } catch {
    return null;
  }
}

export const getStorefrontCategories = cache(
  async (): Promise<StorefrontCategoriesResult> => {
    const data = await fetchStorefrontJson<CategoriesListData>(
      "/categories?includeEmpty=true",
      { next: { revalidate: 300, tags: ["categories"] } },
      2500
    );

    if (!data || !Array.isArray(data.items)) {
      return { categories: [], isUnavailable: true };
    }

    return { categories: data.items, isUnavailable: false };
  }
);

const CATEGORY_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;
const PRODUCT_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

async function fetchDetailBySlug<T>(
  path: string,
  init: RequestInit & { next?: { revalidate?: number; tags?: string[] } },
  timeoutMs: number
): Promise<{ data: T | null; isNotFound: boolean; isUnavailable: boolean }> {
  try {
    const response = await fetch(`${serverEnv.apiUrl}${path}`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      ...init,
    });

    if (response.status === 400 || response.status === 404) {
      return { data: null, isNotFound: true, isUnavailable: false };
    }

    if (!response.ok) {
      return { data: null, isNotFound: false, isUnavailable: true };
    }

    const payload = (await response.json()) as Partial<ApiSuccessResponse<T>>;
    if (!payload?.success || payload.data === undefined) {
      return { data: null, isNotFound: false, isUnavailable: true };
    }

    return { data: payload.data, isNotFound: false, isUnavailable: false };
  } catch {
    return { data: null, isNotFound: false, isUnavailable: true };
  }
}

export const getStorefrontCategoryBySlug = cache(
  async (slug: string): Promise<StorefrontCategoryDetailResult> => {
    const trimmedSlug = slug.trim();
    if (
      !trimmedSlug ||
      trimmedSlug.length > 150 ||
      !CATEGORY_SLUG_REGEX.test(trimmedSlug)
    ) {
      return { category: null, isNotFound: true, isUnavailable: false };
    }

    const result = await fetchDetailBySlug<CategoryDetailData>(
      `/categories/${encodeURIComponent(trimmedSlug.toLowerCase())}`,
      { next: { revalidate: 300, tags: ["categories"] } },
      2500
    );

    if (result.isNotFound) {
      return { category: null, isNotFound: true, isUnavailable: false };
    }

    if (result.isUnavailable || !result.data?.category) {
      return { category: null, isNotFound: false, isUnavailable: true };
    }

    return {
      category: result.data.category,
      isNotFound: false,
      isUnavailable: false,
    };
  }
);

export const getStorefrontProductBySlug = cache(
  async (slug: string): Promise<StorefrontProductDetailResult> => {
    const trimmedSlug = slug.trim();
    if (
      !trimmedSlug ||
      trimmedSlug.length > 220 ||
      !PRODUCT_SLUG_REGEX.test(trimmedSlug)
    ) {
      return { product: null, isNotFound: true, isUnavailable: false };
    }

    const result = await fetchDetailBySlug<ProductDetailData>(
      `/products/${encodeURIComponent(trimmedSlug.toLowerCase())}`,
      { cache: "no-store" },
      3000
    );

    if (result.isNotFound) {
      return { product: null, isNotFound: true, isUnavailable: false };
    }

    if (result.isUnavailable || !result.data?.product) {
      return { product: null, isNotFound: false, isUnavailable: true };
    }

    return {
      product: result.data.product,
      isNotFound: false,
      isUnavailable: false,
    };
  }
);

export async function getStorefrontProducts(
  params: ProductsQueryParams = {}
): Promise<StorefrontProductsResult> {
  const queryString = buildQueryString(params);
  const data = await fetchStorefrontJson<PaginatedProductsData>(
    `/products${queryString}`,
    { cache: "no-store" }
  );

  if (!data || !Array.isArray(data.items)) {
    return { items: [], pagination: EMPTY_PAGINATION, isUnavailable: true };
  }

  return {
    items: data.items,
    pagination: data.pagination ?? EMPTY_PAGINATION,
    isUnavailable: false,
  };
}

export const getFeaturedHomepageProducts = cache(async () =>
  getStorefrontProducts({ featured: true, sort: "featured", limit: 8 })
);

export const getNewestHomepageProducts = cache(async () =>
  getStorefrontProducts({ sort: "newest", limit: 12 })
);

export async function getStorefrontBanners(
  params: BannersQueryParams = {}
): Promise<StorefrontBannersResult> {
  const queryString = buildQueryString(params);
  const data = await fetchStorefrontJson<BannersListData>(
    `/banners${queryString}`,
    { cache: "no-store" }
  );

  if (!data || !Array.isArray(data.items)) {
    return { items: [], isUnavailable: true };
  }

  return { items: data.items, isUnavailable: false };
}

export const getHomepageHeroBanners = cache(async () =>
  getStorefrontBanners({ placement: "homepage_hero", limit: 6 })
);

export const getHomepagePromoBanners = cache(async () =>
  getStorefrontBanners({ placement: "homepage_promo", limit: 4 })
);
