import { apiGet } from "@/lib/api/axios";
import { DEFAULT_COUNTRY, type MarketCountry } from "@/lib/market";
import type {
  CategoriesListData,
  CategoryDetail,
  CategoryDetailData,
  CategoryItem,
  PaginatedProductsData,
  ProductDetail,
  ProductDetailData,
  ProductsQueryParams,
} from "@/types/catalog";

export const catalogApi = {
  async getCategories(
    country: MarketCountry = DEFAULT_COUNTRY,
    signal?: AbortSignal
  ): Promise<CategoryItem[]> {
    const data = await apiGet<CategoriesListData>("/categories", {
      params: { includeEmpty: true, country },
      skipAuthRefresh: true,
      signal,
    });
    return data.items;
  },

  async getCategoryBySlug(
    slug: string,
    country: MarketCountry = DEFAULT_COUNTRY,
    signal?: AbortSignal
  ): Promise<CategoryDetail> {
    const data = await apiGet<CategoryDetailData>(
      `/categories/${encodeURIComponent(slug.trim().toLowerCase())}`,
      {
        params: { country },
        skipAuthRefresh: true,
        signal,
      }
    );
    return data.category;
  },

  getProducts(
    params: ProductsQueryParams = {},
    signal?: AbortSignal
  ): Promise<PaginatedProductsData> {
    return apiGet<PaginatedProductsData>("/products", {
      params: {
        country: DEFAULT_COUNTRY,
        ...params,
      },
      skipAuthRefresh: true,
      signal,
    });
  },

  async getProductBySlug(
    slug: string,
    country: MarketCountry = DEFAULT_COUNTRY,
    signal?: AbortSignal
  ): Promise<ProductDetail> {
    const data = await apiGet<ProductDetailData>(
      `/products/${encodeURIComponent(slug.trim().toLowerCase())}`,
      {
        params: { country },
        skipAuthRefresh: true,
        signal,
      }
    );
    return data.product;
  },
};
