import "server-only";
import { cache } from "react";
import axios from "axios";
import { buildQueryString, createServerAxios } from "@/lib/api/axios";
import { serverEnv } from "@/lib/env.server";
import { DEFAULT_COUNTRY, type MarketCountry } from "@/lib/market";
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

export async function fetchStorefrontJson<T>(
  path: string,
  timeoutMs = 3000
): Promise<T | null> {
  const client = createServerAxios({
    baseURL: serverEnv.apiUrl,
    timeoutMs,
  });

  try {
    const response = await client.get<Partial<ApiSuccessResponse<T>>>(path);
    const payload = response.data;
    if (!payload?.success || payload.data === undefined) {
      return null;
    }
    return payload.data;
  } catch {
    return null;
  }
}

export const getStorefrontCategories = cache(
  async (
    country: MarketCountry = DEFAULT_COUNTRY
  ): Promise<StorefrontCategoriesResult> => {
    const data = await fetchStorefrontJson<CategoriesListData>(
      `/categories?includeEmpty=true&country=${country}`,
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

export async function fetchDetailBySlug<T>(
  path: string,
  timeoutMs: number
): Promise<{ data: T | null; isNotFound: boolean; isUnavailable: boolean }> {
  const client = createServerAxios({
    baseURL: serverEnv.apiUrl,
    timeoutMs,
  });

  try {
    const response = await client.get<Partial<ApiSuccessResponse<T>>>(path);
    const payload = response.data;
    if (!payload?.success || payload.data === undefined) {
      return { data: null, isNotFound: false, isUnavailable: true };
    }
    return { data: payload.data, isNotFound: false, isUnavailable: false };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status;
      if (status === 400 || status === 404) {
        return { data: null, isNotFound: true, isUnavailable: false };
      }
    }
    return { data: null, isNotFound: false, isUnavailable: true };
  }
}

export const getStorefrontCategoryBySlug = cache(
  async (
    slug: string,
    country: MarketCountry = DEFAULT_COUNTRY
  ): Promise<StorefrontCategoryDetailResult> => {
    const trimmedSlug = slug.trim();
    if (
      !trimmedSlug ||
      trimmedSlug.length > 150 ||
      !CATEGORY_SLUG_REGEX.test(trimmedSlug)
    ) {
      return { category: null, isNotFound: true, isUnavailable: false };
    }

    const result = await fetchDetailBySlug<CategoryDetailData>(
      `/categories/${encodeURIComponent(trimmedSlug.toLowerCase())}?country=${country}`,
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
  async (
    slug: string,
    country: MarketCountry = DEFAULT_COUNTRY
  ): Promise<StorefrontProductDetailResult> => {
    const trimmedSlug = slug.trim();
    if (
      !trimmedSlug ||
      trimmedSlug.length > 220 ||
      !PRODUCT_SLUG_REGEX.test(trimmedSlug)
    ) {
      return { product: null, isNotFound: true, isUnavailable: false };
    }

    const result = await fetchDetailBySlug<ProductDetailData>(
      `/products/${encodeURIComponent(trimmedSlug.toLowerCase())}?country=${country}`,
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
  const queryString = buildQueryString({
    country: DEFAULT_COUNTRY,
    ...params,
  });
  const data = await fetchStorefrontJson<PaginatedProductsData>(
    `/products${queryString}`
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

export const getBestSellerHomepageProducts = cache(
  async (country: MarketCountry = DEFAULT_COUNTRY) =>
    getStorefrontProducts({
      country,
      bestSeller: true,
      sort: "best_seller",
      limit: 8,
    })
);

export const getFeaturedHomepageProducts = cache(
  async (country: MarketCountry = DEFAULT_COUNTRY) =>
    getStorefrontProducts({ country, featured: true, sort: "featured", limit: 8 })
);

export const getNewestHomepageProducts = cache(
  async (country: MarketCountry = DEFAULT_COUNTRY) =>
    getStorefrontProducts({ country, sort: "newest", limit: 12 })
);

export const getInitialExploreHomepageProducts = cache(
  async (country: MarketCountry = DEFAULT_COUNTRY) =>
    getStorefrontProducts({ country, page: 1, limit: 8, sort: "newest" })
);

export async function getStorefrontBanners(
  params: BannersQueryParams = {}
): Promise<StorefrontBannersResult> {
  const queryString = buildQueryString(params);
  const data = await fetchStorefrontJson<BannersListData>(
    `/banners${queryString}`
  );

  if (!data || !Array.isArray(data.items)) {
    return { items: [], isUnavailable: true };
  }

  return { items: data.items, isUnavailable: false };
}

export const getHomepageHeroBanners = cache(async () =>
  getStorefrontBanners({ placement: "homepage_hero", limit: 10 })
);

export const getHomepagePromoBanners = cache(async () =>
  getStorefrontBanners({ placement: "homepage_promo", limit: 2 })
);
