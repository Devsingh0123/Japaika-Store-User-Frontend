import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { ApiSuccessResponse } from "@/types/api";
import type {
  BannerItem,
  BannersListData,
  BannersQueryParams,
} from "@/types/banner";

export async function fetchBanners(
  params: BannersQueryParams = {}
): Promise<BannerItem[]> {
  const queryParams: Record<string, string | number> = {};

  if (params.placement) {
    queryParams.placement = params.placement;
  }
  if (params.limit !== undefined) {
    queryParams.limit = params.limit;
  }

  const response = await apiClient.get<ApiSuccessResponse<BannersListData>>(
    API_ENDPOINTS.banners,
    { params: queryParams }
  );

  return response.data.data.items;
}
