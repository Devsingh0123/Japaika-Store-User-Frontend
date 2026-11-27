import { apiGet, apiPost, buildQueryString } from "@/lib/api/axios";
import type { MarketCountry } from "@/lib/market";
import type {
  PublicCouponsResponse,
  ValidateCouponRequest,
  ValidateCouponResponse,
} from "@/types/coupon";

export const couponsApi = {
  getPublicCoupons(
    country: MarketCountry,
    signal?: AbortSignal
  ): Promise<PublicCouponsResponse> {
    const query = buildQueryString({ country });
    return apiGet<PublicCouponsResponse>(`/coupons${query}`, {
      signal,
      skipAuthRefresh: true,
    });
  },

  validateCartAndCoupon(
    payload: ValidateCouponRequest,
    signal?: AbortSignal
  ): Promise<ValidateCouponResponse> {
    return apiPost<ValidateCouponResponse, ValidateCouponRequest>(
      "/coupons/validate",
      payload,
      {
        signal,
        skipAuthRefresh: true,
      }
    );
  },
};
