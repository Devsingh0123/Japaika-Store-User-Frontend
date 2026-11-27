import axios from "axios";
import {
  ApiClientError,
  apiClient,
  apiGet,
  apiPost,
  buildQueryString,
  normalizeAxiosError,
} from "@/lib/api/axios";
import {
  extractFilenameFromContentDisposition,
  sanitizeInvoiceFilename,
} from "@/lib/checkout-helpers";
import type { MarketCountry } from "@/lib/market";
import type { ApiErrorResponse } from "@/types/api";
import type {
  CancelOrderPayload,
  CreateCheckoutOrderPayload,
  CreateCheckoutOrderResponse,
  OrderDetailResponse,
  OrderInvoiceResponse,
  OrderListQueryParams,
  OrderListResponse,
  ShippingConfigResponse,
  VerifyPaymentPayload,
} from "@/types/order";

export interface DownloadedInvoicePdf {
  blob: Blob;
  filename: string;
}

async function normalizeBlobError(error: unknown): Promise<ApiClientError> {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    try {
      const text = await error.response.data.text();
      const parsed = JSON.parse(text) as Partial<ApiErrorResponse>;
      if (parsed?.error?.code || parsed?.error?.message) {
        return new ApiClientError({
          status: error.response.status,
          code: parsed.error.code ?? "API_ERROR",
          message:
            parsed.error.message ??
            "Unable to download invoice PDF right now.",
          details: Array.isArray(parsed.error.details)
            ? parsed.error.details
            : [],
        });
      }
    } catch {
      // Fall through to standard normalization
    }
  }

  return normalizeAxiosError(error);
}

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

  getOrderInvoice(
    orderNumber: string,
    signal?: AbortSignal
  ): Promise<OrderInvoiceResponse> {
    return apiGet<OrderInvoiceResponse>(
      `/orders/${encodeURIComponent(orderNumber.trim().toUpperCase())}/invoice`,
      { signal }
    );
  },

  async fetchOrderInvoicePdf(
    orderNumber: string,
    disposition: "attachment" | "inline" = "attachment"
  ): Promise<DownloadedInvoicePdf> {
    const normalized = orderNumber.trim().toUpperCase();
    const query = buildQueryString({ disposition });

    try {
      const response = await apiClient.get<Blob>(
        `/orders/${encodeURIComponent(normalized)}/invoice/pdf${query}`,
        {
          responseType: "blob",
          headers: {
            Accept: "application/pdf",
          },
        }
      );

      const dispositionHeader =
        typeof response.headers["content-disposition"] === "string"
          ? response.headers["content-disposition"]
          : null;
      const filename =
        extractFilenameFromContentDisposition(dispositionHeader) ??
        sanitizeInvoiceFilename(normalized);

      return {
        blob: response.data,
        filename,
      };
    } catch (error) {
      throw await normalizeBlobError(error);
    }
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
