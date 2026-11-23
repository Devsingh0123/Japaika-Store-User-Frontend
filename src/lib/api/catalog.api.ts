import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { ApiSuccessResponse } from "@/types/api";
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

export async function fetchCategories(options?: {
  includeEmpty?: boolean;
}): Promise<CategoryItem[]> {
  const includeEmpty = options?.includeEmpty ?? true;
  const response = await apiClient.get<ApiSuccessResponse<CategoriesListData>>(
    API_ENDPOINTS.catalog.categories,
    {
      params: { includeEmpty: includeEmpty ? "true" : "false" },
    }
  );
  return response.data.data.items;
}

export async function fetchCategoryBySlug(
  slug: string
): Promise<CategoryDetail> {
  const response = await apiClient.get<ApiSuccessResponse<CategoryDetailData>>(
    API_ENDPOINTS.catalog.categoryBySlug(slug)
  );
  return response.data.data.category;
}

export async function fetchProducts(
  params: ProductsQueryParams = {}
): Promise<PaginatedProductsData> {
  const queryParams: Record<string, string | number> = {};

  if (params.page !== undefined) queryParams.page = params.page;
  if (params.limit !== undefined) queryParams.limit = params.limit;
  if (params.search) queryParams.search = params.search;
  if (params.q) queryParams.q = params.q;
  if (params.category) queryParams.category = params.category;
  if (params.categoryId) queryParams.categoryId = params.categoryId;
  if (params.productType) queryParams.productType = params.productType;
  if (params.featured !== undefined) {
    queryParams.featured = params.featured ? "true" : "false";
  }
  if (params.inStock !== undefined) {
    queryParams.inStock = params.inStock ? "true" : "false";
  }
  if (params.onSale !== undefined) {
    queryParams.onSale = params.onSale ? "true" : "false";
  }
  if (params.minPrice !== undefined) queryParams.minPrice = params.minPrice;
  if (params.maxPrice !== undefined) queryParams.maxPrice = params.maxPrice;
  if (params.sort) queryParams.sort = params.sort;

  const response = await apiClient.get<
    ApiSuccessResponse<PaginatedProductsData>
  >(API_ENDPOINTS.catalog.products, { params: queryParams });

  return response.data.data;
}

export async function fetchProductBySlug(slug: string): Promise<ProductDetail> {
  const response = await apiClient.get<ApiSuccessResponse<ProductDetailData>>(
    API_ENDPOINTS.catalog.productBySlug(slug)
  );
  return response.data.data.product;
}
