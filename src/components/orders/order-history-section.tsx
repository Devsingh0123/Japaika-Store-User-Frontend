"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, FileDown, Loader2, Package, ShoppingBag } from "lucide-react";
import {
  formatOrderDate,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  isOrderInvoiceAvailable,
  parseCheckoutError,
} from "@/lib/checkout-helpers";
import { formatPrice } from "@/lib/format";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import { localizePath, type MarketCountry } from "@/lib/market";
import { cn } from "@/lib/utils";
import {
  useDownloadInvoicePdfMutation,
  useOrdersQuery,
} from "@/hooks/use-checkout";
import type { OrderStatus } from "@/types/order";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export interface OrderHistorySectionProps {
  country: MarketCountry;
}

const STATUS_FILTERS: Array<{ value: OrderStatus | "all"; label: string }> = [
  { value: "all", label: "All Orders" },
  { value: "pending_payment", label: "Pending Payment" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export function OrderHistorySection({ country }: OrderHistorySectionProps) {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [page, setPage] = useState(1);
  const [downloadingOrderNumber, setDownloadingOrderNumber] = useState<
    string | null
  >(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

  const ordersQuery = useOrdersQuery({
    page,
    limit: 10,
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
  });
  const downloadInvoicePdfMutation = useDownloadInvoicePdfMutation();

  async function handleDownloadInvoice(orderNumber: string) {
    setInvoiceError(null);
    setDownloadingOrderNumber(orderNumber);
    try {
      await downloadInvoicePdfMutation.mutateAsync({
        orderNumber,
        disposition: "attachment",
      });
    } catch (error) {
      setInvoiceError(parseCheckoutError(error).message);
    } finally {
      setDownloadingOrderNumber(null);
    }
  }

  const orders = ordersQuery.data?.items ?? [];
  const pagination = ordersQuery.data?.pagination;

  return (
    <div className="space-y-5">
      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => {
          const active = statusFilter === filter.value;
          return (
            <button
              key={filter.value}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setStatusFilter(filter.value);
                setPage(1);
              }}
              className={cn(
                "min-h-10 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:border-foreground/30 hover:bg-secondary/70"
              )}
            >
              {filter.label}
            </button>
          );
        })}
      </div>

      {invoiceError ? (
        <StatusBanner variant="error">{invoiceError}</StatusBanner>
      ) : null}

      {/* Content */}
      {ordersQuery.isPending ? (
        <div
          aria-busy="true"
          aria-label="Loading orders"
          className="space-y-4"
        >
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
        </div>
      ) : ordersQuery.isError ? (
        <StatusBanner variant="error" title="Could not load order history">
          <p>{parseCheckoutError(ordersQuery.error).message}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void ordersQuery.refetch()}
            className="mt-2.5"
          >
            Retry
          </Button>
        </StatusBanner>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Package aria-hidden="true" className="size-6" />}
          title={
            statusFilter === "all"
              ? "No orders yet"
              : "No matching orders found"
          }
          description={
            statusFilter === "all"
              ? "Once you complete a purchase, your orders, receipts, and tracking updates will appear here."
              : "You have no orders matching the selected status filter."
          }
          action={
            statusFilter === "all" ? (
              <Link
                href={localizePath("/products", country)}
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "min-h-11 gap-2"
                )}
              >
                <span>Explore Collection</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            ) : (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setStatusFilter("all");
                  setPage(1);
                }}
              >
                Show All Orders
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusMeta = getOrderStatusMeta(order.status);
            const paymentMeta = getPaymentStatusMeta(order.paymentStatus);
            const detailHref = localizePath(
              `/orders/${encodeURIComponent(order.orderNumber)}`,
              country
            );

            return (
              <article
                key={order.id}
                className="rounded-2xl border border-border bg-card p-5 transition-colors hover:border-foreground/20"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={detailHref}
                        className="font-mono text-sm font-semibold text-foreground hover:text-accent"
                      >
                        {order.orderNumber}
                      </Link>
                      <Badge variant={statusMeta.variant}>
                        {statusMeta.label}
                      </Badge>
                      <Badge variant={paymentMeta.variant}>
                        {paymentMeta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {order.createdAt
                        ? `Placed ${formatOrderDate(order.createdAt)} · `
                        : ""}
                      {order.itemCount}{" "}
                      {order.itemCount === 1 ? "item" : "items"} ·{" "}
                      {order.country} ({order.currency})
                      {order.invoice?.invoiceNumber
                        ? ` · Invoice ${order.invoice.invoiceNumber}`
                        : ""}
                    </p>
                  </div>

                  <p className="text-lg font-semibold text-foreground tabular-nums">
                    {formatPrice(order.grandTotalAmount, order.currency)}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    {order.itemsPreview.map((item, idx) => {
                      const optimize = isNextOptimizedImageUrl(item.imageUrl);
                      return (
                        <div
                          key={`${order.id}-preview-${idx}`}
                          className="relative size-12 overflow-hidden rounded-lg border border-border bg-surface-warm"
                          title={item.productName}
                        >
                          {item.imageUrl ? (
                            <Image
                              src={item.imageUrl}
                              alt={item.productName}
                              fill
                              sizes="48px"
                              unoptimized={!optimize}
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                              <ShoppingBag
                                aria-hidden="true"
                                className="size-4"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {order.itemsPreview[0] ? (
                      <div className="min-w-0">
                        <p className="line-clamp-1 text-xs font-medium text-foreground">
                          {order.itemsPreview[0].productName}
                        </p>
                        {order.itemCount > order.itemsPreview[0].quantity ? (
                          <p className="text-[11px] text-muted-foreground">
                            +{" "}
                            {order.itemCount - order.itemsPreview[0].quantity}{" "}
                            more
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isOrderInvoiceAvailable(order) ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={downloadingOrderNumber === order.orderNumber}
                        onClick={() =>
                          void handleDownloadInvoice(order.orderNumber)
                        }
                        className="min-h-10 gap-1.5 text-xs font-semibold"
                      >
                        {downloadingOrderNumber === order.orderNumber ? (
                          <Loader2
                            aria-hidden="true"
                            className="size-3.5 animate-spin"
                          />
                        ) : (
                          <FileDown aria-hidden="true" className="size-3.5" />
                        )}
                        <span>Invoice PDF</span>
                      </Button>
                    ) : null}

                    <Link
                      href={detailHref}
                      className={cn(
                        buttonVariants({
                          variant:
                            order.status === "pending_payment"
                              ? "default"
                              : "outline",
                          size: "sm",
                        }),
                        "min-h-10 gap-1.5 text-xs font-semibold"
                      )}
                    >
                      <span>
                        {order.status === "pending_payment"
                          ? "Complete Payment"
                          : "View Details"}
                      </span>
                      <ArrowRight aria-hidden="true" className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-muted-foreground tabular-nums">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.totalItems} orders)
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
