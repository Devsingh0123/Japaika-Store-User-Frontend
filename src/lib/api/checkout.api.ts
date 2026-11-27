import { apiGet, apiPost, buildQueryString } from "@/lib/api/axios";
import type { MarketCountry } from "@/lib/market";
import type {
  CancelOrderPayload,
  CreateCheckoutOrderPayload,
  CreateCheckoutOrderResponse,
  OrderDetailResponse,
  OrderListQueryParams,
  OrderListResponse,
  ShippingConfigResponse,
  VerifyPaymentPayload,
} from "@/types/order";

export const checkoutApi = {
  getShippingConfig(
    country: MarketCountry,
    signal?: AbortSignal
  ): Promise<ShippingConfigResponse> {
    const query = buildQueryString({ country });
    return apiGet<ShippingConfigResponse>(`/checkout/shipping${query}`, {
      signal,
      skipAuthRefresh: true,
    });
  },

  createOrder(
    payload: CreateCheckoutOrderPayload
  ): Promise<CreateCheckoutOrderResponse> {
    return apiPost<CreateCheckoutOrderResponse, CreateCheckoutOrderPayload>(
      "/checkout/create-order",
      payload
    );
  },

  verifyPayment(payload: VerifyPaymentPayload): Promise<OrderDetailResponse> {
    return apiPost<OrderDetailResponse, VerifyPaymentPayload>(
      "/checkout/verify-payment",
      payload
    );
  },

  listOrders(
    params: OrderListQueryParams = {},
    signal?: AbortSignal
  ): Promise<OrderListResponse> {
    const query = buildQueryString(params);
    return apiGet<OrderListResponse>(`/orders${query}`, { signal });
  },

  getOrderByNumber(
    orderNumber: string,
    signal?: AbortSignal
  ): Promise<OrderDetailResponse> {
    return apiGet<OrderDetailResponse>(
      `/orders/${encodeURIComponent(orderNumber.trim().toUpperCase())}`,
      { signal }
    );
  },

  retryOrderPayment(orderNumber: string): Promise<CreateCheckoutOrderResponse> {
    return apiPost<CreateCheckoutOrderResponse>(
      `/orders/${encodeURIComponent(orderNumber.trim().toUpperCase())}/retry-payment`
    );
  },

  cancelOrder(
    orderNumber: string,
    payload: CancelOrderPayload = {}
  ): Promise<OrderDetailResponse> {
    return apiPost<OrderDetailResponse, CancelOrderPayload>(
      `/orders/${encodeURIComponent(orderNumber.trim().toUpperCase())}/cancel`,
      payload
    );
  },
};
