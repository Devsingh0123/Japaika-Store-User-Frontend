"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { checkoutApi } from "@/lib/api/checkout.api";
import type { MarketCountry } from "@/lib/market";
import { queryKeys } from "@/lib/query/query-keys";
import type {
  CancelOrderPayload,
  CreateCheckoutOrderPayload,
  OrderListQueryParams,
  VerifyPaymentPayload,
} from "@/types/order";

export function useShippingConfigQuery(
  country: MarketCountry,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: queryKeys.checkout.shipping(country),
    queryFn: ({ signal }) => checkoutApi.getShippingConfig(country, signal),
    enabled: options?.enabled ?? true,
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

export function useCreateOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCheckoutOrderPayload) =>
      checkoutApi.createOrder(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(
        queryKeys.orders.detail(data.order.orderNumber),
        { order: data.order }
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.catalog.all });
    },
  });
}

export function useVerifyPaymentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: VerifyPaymentPayload) =>
      checkoutApi.verifyPayment(payload),
    onSuccess: (data) => {
      queryClient.setQueryData(
        queryKeys.orders.detail(data.order.orderNumber),
        data
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
    },
  });
}

export function useOrdersQuery(
  params: OrderListQueryParams = {},
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: queryKeys.orders.list(params),
    queryFn: ({ signal }) => checkoutApi.listOrders(params, signal),
    enabled: options?.enabled ?? true,
    staleTime: 30_000,
  });
}

export function useOrderDetailQuery(
  orderNumber: string,
  options?: { enabled?: boolean }
) {
  const normalized = orderNumber.trim().toUpperCase();
  return useQuery({
    queryKey: queryKeys.orders.detail(normalized),
    queryFn: ({ signal }) => checkoutApi.getOrderByNumber(normalized, signal),
    enabled: Boolean(normalized) && (options?.enabled ?? true),
    staleTime: 15_000,
    retry: false,
  });
}

export function useOrderInvoiceQuery(
  orderNumber: string,
  options?: { enabled?: boolean }
) {
  const normalized = orderNumber.trim().toUpperCase();
  return useQuery({
    queryKey: queryKeys.orders.invoice(normalized),
    queryFn: ({ signal }) => checkoutApi.getOrderInvoice(normalized, signal),
    enabled: Boolean(normalized) && (options?.enabled ?? true),
    staleTime: 5 * 60_000,
    retry: false,
  });
}

export function useDownloadInvoicePdfMutation() {
  return useMutation({
    mutationFn: async ({
      orderNumber,
      disposition = "attachment",
    }: {
      orderNumber: string;
      disposition?: "attachment" | "inline";
    }) => {
      const { blob, filename } = await checkoutApi.fetchOrderInvoicePdf(
        orderNumber,
        disposition
      );
      const objectUrl = URL.createObjectURL(blob);

      if (disposition === "inline") {
        const previewWindow = window.open(
          objectUrl,
          "_blank",
          "noopener,noreferrer"
        );
        if (!previewWindow) {
          // Fallback to download if popup blocker prevented new tab
          const anchor = document.createElement("a");
          anchor.href = objectUrl;
          anchor.download = filename;
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
        }
      } else {
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      }

      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
      }, 60_000);

      return { filename };
    },
  });
}

export function useRetryPaymentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (orderNumber: string) =>
      checkoutApi.retryOrderPayment(orderNumber),
    onSuccess: (data) => {
      queryClient.setQueryData(
        queryKeys.orders.detail(data.order.orderNumber),
        { order: data.order }
      );
    },
  });
}

export function useCancelOrderMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      orderNumber,
      payload,
    }: {
      orderNumber: string;
      payload?: CancelOrderPayload;
    }) => checkoutApi.cancelOrder(orderNumber, payload),
    onSuccess: (data) => {
      queryClient.setQueryData(
        queryKeys.orders.detail(data.order.orderNumber),
        data
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.catalog.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.coupons.all });
    },
  });
}
