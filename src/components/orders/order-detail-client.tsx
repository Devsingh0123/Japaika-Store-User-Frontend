"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  Loader2,
  Lock,
  MapPin,
  Package,
  Pencil,
  Printer,
  RefreshCw,
  ShoppingBag,
  Star,
  Truck,
  XCircle,
} from "lucide-react";
import { isApiClientError } from "@/lib/api/axios";
import { getReviewStatusMeta, parseReviewError } from "@/lib/api/reviews.api";
import {
  buildThankYouPath,
  canCancelOrder,
  canRetryOrderPayment,
  formatOrderDate,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  isOrderInvoiceAvailable,
  isSafeExternalTrackingUrl,
  parseCheckoutError,
} from "@/lib/checkout-helpers";
import { formatPrice } from "@/lib/format";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import { localizePath, type MarketCountry } from "@/lib/market";
import { openRazorpayCheckout } from "@/lib/razorpay";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import { useAuthSession } from "@/hooks/use-auth";
import {
  useCancelOrderMutation,
  useDownloadInvoicePdfMutation,
  useOrderDetailQuery,
  useRetryPaymentMutation,
  useVerifyPaymentMutation,
} from "@/hooks/use-checkout";
import {
  useCreateProductReviewMutation,
  useMyReviewsQuery,
  useUpdateReviewMutation,
} from "@/hooks/use-reviews";
import type { CustomerUser } from "@/types/auth";
import type { CustomerOwnReview, ReviewFormSubmitValues } from "@/types/review";
import { OrderInvoiceModal } from "@/components/orders/order-invoice-modal";
import { ReviewForm } from "@/components/reviews/review-form";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export interface OrderDetailClientProps {
  country: MarketCountry;
  orderNumber: string;
  initialUser: CustomerUser | null;
  initialSuspended?: boolean;
}

function formatOptionPairs(
  optionValues: Record<string, string> | null,
  variantTitle: string | null
): string | null {
  if (optionValues) {
    const pairs = Object.entries(optionValues)
      .map(([k, v]) => [k.trim(), v.trim()] as const)
      .filter(([k, v]) => Boolean(k && v));
    if (pairs.length > 0) {
      return pairs.map(([k, v]) => `${k}: ${v}`).join(" · ");
    }
  }
  const trimmed = variantTitle?.trim();
  if (trimmed && trimmed.toLowerCase() !== "default") {
    return trimmed;
  }
  return null;
}

function OrderDetailSkeleton() {
  return (
    <Container className="py-8 sm:py-12">
      <div
        aria-busy="true"
        aria-label="Loading order details"
        className="space-y-6"
      >
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Skeleton className="h-56 w-full rounded-2xl" />
            <Skeleton className="h-44 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </Container>
  );
}

export function OrderDetailClient({
  country,
  orderNumber,
  initialUser,
  initialSuspended = false,
}: OrderDetailClientProps) {
  const router = useRouter();
  const {
    user: ctxUser,
    status: ctxStatus,
    setAuthenticatedUser,
    restoreSession,
  } = useAuthSession();

  const [recoveryDone, setRecoveryDone] = useState(
    Boolean(initialUser || initialSuspended)
  );
  const syncedInitialUserIdRef = useRef<string | null>(null);
  const recoveryPromiseRef = useRef<Promise<CustomerUser | null> | null>(null);

  const sessionUser = ctxUser ?? initialUser;
  const isSuspended = initialSuspended || ctxStatus === "suspended";
  const isAuthReady = Boolean(sessionUser) && !isSuspended;

  useEffect(() => {
    if (!initialUser || syncedInitialUserIdRef.current === initialUser.id) {
      return;
    }
    syncedInitialUserIdRef.current = initialUser.id;
    setAuthenticatedUser(initialUser);
  }, [initialUser, setAuthenticatedUser]);

  useEffect(() => {
    if (initialUser || initialSuspended) {
      return;
    }
    if (!recoveryPromiseRef.current) {
      recoveryPromiseRef.current = restoreSession({ force: true });
    }
    let cancelled = false;
    void recoveryPromiseRef.current.then(() => {
      if (!cancelled) {
        setRecoveryDone(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [initialUser, initialSuspended, restoreSession]);

  useEffect(() => {
    if (initialUser || initialSuspended || !recoveryDone) {
      return;
    }
    if (!ctxUser && !isSuspended && ctxStatus === "unauthenticated") {
      const targetPath = localizePath(
        `/orders/${encodeURIComponent(orderNumber)}`,
        country
      );
      const loginPath = localizePath("/login", country);
      router.replace(`${loginPath}?next=${encodeURIComponent(targetPath)}`);
    }
  }, [
    country,
    ctxStatus,
    ctxUser,
    initialSuspended,
    initialUser,
    isSuspended,
    orderNumber,
    recoveryDone,
    router,
  ]);

  const orderQuery = useOrderDetailQuery(orderNumber, {
    enabled: isAuthReady,
  });
  const retryPaymentMutation = useRetryPaymentMutation();
  const verifyPaymentMutation = useVerifyPaymentMutation();
  const cancelOrderMutation = useCancelOrderMutation();
  const downloadInvoicePdfMutation = useDownloadInvoicePdfMutation();

  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [isPaymentBusy, setIsPaymentBusy] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [reviewTarget, setReviewTarget] = useState<{
    productSlug: string;
    productName: string;
    imageUrl: string | null;
    existingReview: CustomerOwnReview | null;
  } | null>(null);
  const [reviewSubmitError, setReviewSubmitError] = useState<string | null>(null);

  const order = orderQuery.data?.order ?? null;
  const isDeliveredOrder = order?.status === "delivered";

  const myReviewsQuery = useMyReviewsQuery(
    { page: 1, limit: 50 },
    isAuthReady && isDeliveredOrder
  );
  const createReviewMutation = useCreateProductReviewMutation(
    reviewTarget?.productSlug ?? ""
  );
  const updateReviewMutation = useUpdateReviewMutation();
  const isReviewSubmitting =
    createReviewMutation.isPending || updateReviewMutation.isPending;

  const { reviewsByProductId, reviewsBySlug } = useMemo(() => {
    const byId = new Map<string, CustomerOwnReview>();
    const bySlug = new Map<string, CustomerOwnReview>();
    for (const rev of myReviewsQuery.data?.items ?? []) {
      if (rev.productId) {
        byId.set(rev.productId, rev);
      }
      if (rev.product?.slug) {
        bySlug.set(rev.product.slug.toLowerCase(), rev);
      }
    }
    return { reviewsByProductId: byId, reviewsBySlug: bySlug };
  }, [myReviewsQuery.data?.items]);

  async function handleSubmitOrderReview(
    values: ReviewFormSubmitValues
  ): Promise<boolean> {
    if (!reviewTarget) {
      return false;
    }
    setReviewSubmitError(null);
    setActionError(null);
    setActionSuccess(null);

    try {
      if (reviewTarget.existingReview) {
        await updateReviewMutation.mutateAsync({
          reviewId: reviewTarget.existingReview.id,
          payload: {
            rating: values.rating,
            title: values.title,
            comment: values.comment,
            images:
              values.retainedImages.length > 0 ? values.retainedImages : null,
          },
          files: values.files,
        });
        setActionSuccess(
          `Your review for ${reviewTarget.productName} was updated and moved back to Pending Review for re-moderation.`
        );
      } else {
        await createReviewMutation.mutateAsync({
          payload: {
            rating: values.rating,
            title: values.title,
            comment: values.comment,
          },
          files: values.files,
        });
        setActionSuccess(
          `Thank you for reviewing ${reviewTarget.productName}! Your review is pending moderation.`
        );
      }
      setReviewTarget(null);
      return true;
    } catch (error) {
      setReviewSubmitError(parseReviewError(error));
      return false;
    }
  }

  const handleCopyOrderNumber = useCallback(async () => {
    if (!order) {
      return;
    }
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }, [order]);

  const handleRetryPayment = useCallback(async () => {
    if (!order || isPaymentBusy) {
      return;
    }
    setActionError(null);
    setActionSuccess(null);
    setIsPaymentBusy(true);

    try {
      const retried = await retryPaymentMutation.mutateAsync(order.orderNumber);
      const outcome = await openRazorpayCheckout({
        orderNumber: retried.order.orderNumber,
        razorpay: retried.razorpay,
      });

      if (outcome.status === "paid") {
        const verified = await verifyPaymentMutation.mutateAsync({
          orderNumber: retried.order.orderNumber,
          razorpayOrderId: outcome.response.razorpay_order_id,
          razorpayPaymentId: outcome.response.razorpay_payment_id,
          razorpaySignature: outcome.response.razorpay_signature,
        });
        router.replace(buildThankYouPath(country, verified.order.orderNumber));
        return;
      } else if (outcome.status === "failed") {
        setActionError(outcome.message);
      } else {
        setActionError(
          "Payment window was closed before completion. You can retry payment anytime while the order is pending."
        );
      }
    } catch (error) {
      const parsed = parseCheckoutError(error, order.currency);
      if (parsed.code === "ORDER_ALREADY_PAID") {
        router.replace(buildThankYouPath(country, order.orderNumber));
        return;
      } else {
        setActionError(parsed.message);
      }
    } finally {
      setIsPaymentBusy(false);
    }
  }, [
    country,
    isPaymentBusy,
    order,
    retryPaymentMutation,
    router,
    verifyPaymentMutation,
  ]);

  const handleConfirmCancel = useCallback(async () => {
    if (!order || cancelOrderMutation.isPending) {
      return;
    }
    setActionError(null);
    setActionSuccess(null);

    const trimmedReason = cancelReason.trim();
    if (trimmedReason.length > 0 && trimmedReason.length < 2) {
      setActionError("Please enter at least 2 characters for the reason, or leave it blank.");
      return;
    }

    try {
      await cancelOrderMutation.mutateAsync({
        orderNumber: order.orderNumber,
        payload: trimmedReason ? { reason: trimmedReason } : {},
      });
      setShowCancelForm(false);
      setCancelReason("");
      setActionSuccess(
        order.paymentStatus === "paid"
          ? "Order cancelled. Your refund has been queued and stock has been released."
          : "Order cancelled and reserved items have been released."
      );
    } catch (error) {
      setActionError(parseCheckoutError(error, order.currency).message);
    }
  }, [cancelOrderMutation, cancelReason, order]);

  if (!isAuthReady || orderQuery.isPending) {
    return <OrderDetailSkeleton />;
  }

  if (orderQuery.isError) {
    const isNotFound =
      isApiClientError(orderQuery.error) && orderQuery.error.status === 404;

    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto max-w-xl">
          <EmptyState
            icon={<Package aria-hidden="true" className="size-6" />}
            title={isNotFound ? "Order not found" : "Unable to load order"}
            description={
              isNotFound
                ? `We could not find order ${orderNumber} in your account.`
                : parseCheckoutError(orderQuery.error).message
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                {!isNotFound ? (
                  <Button
                    type="button"
                    variant="default"
                    size="lg"
                    onClick={() => void orderQuery.refetch()}
                  >
                    Retry
                  </Button>
                ) : null}
                <Link
                  href={localizePath("/account?tab=orders", country)}
                  className={cn(
                    buttonVariants({
                      variant: isNotFound ? "default" : "outline",
                      size: "lg",
                    }),
                    "min-h-11 gap-2"
                  )}
                >
                  <span>View My Orders</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            }
          />
        </div>
      </Container>
    );
  }

  if (!order) {
    return null;
  }

  const orderStatusMeta = getOrderStatusMeta(order.status);
  const paymentStatusMeta = getPaymentStatusMeta(order.paymentStatus);
  const retryAllowed = canRetryOrderPayment(order);
  const cancelAllowed = canCancelOrder(order);
  const invoiceAvailable = isOrderInvoiceAvailable(order);
  const hasSafeTrackingUrl = isSafeExternalTrackingUrl(
    order.tracking.trackingUrl
  );

  async function handleDownloadInvoicePdf() {
    if (!order || downloadInvoicePdfMutation.isPending) {
      return;
    }
    setActionError(null);
    try {
      await downloadInvoicePdfMutation.mutateAsync({
        orderNumber: order.orderNumber,
        disposition: "attachment",
      });
    } catch (error) {
      setActionError(parseCheckoutError(error, order.currency).message);
    }
  }

  return (
    <Container className="py-8 sm:py-12">
      <div className="space-y-6">
        {/* Top Navigation, Invoice & Print */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href={localizePath("/account?tab=orders", country)}
            className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:text-accent hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            <span>Back to My Orders</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {invoiceAvailable ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsInvoiceModalOpen(true)}
                  className="min-h-10 gap-1.5 text-xs font-semibold"
                >
                  <FileText aria-hidden="true" className="size-3.5" />
                  <span>View Invoice</span>
                </Button>
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  disabled={downloadInvoicePdfMutation.isPending}
                  onClick={() => void handleDownloadInvoicePdf()}
                  className="min-h-10 gap-1.5 text-xs font-semibold"
                >
                  {downloadInvoicePdfMutation.isPending ? (
                    <Loader2
                      aria-hidden="true"
                      className="size-3.5 animate-spin"
                    />
                  ) : (
                    <FileDown aria-hidden="true" className="size-3.5" />
                  )}
                  <span>Download PDF</span>
                </Button>
              </>
            ) : null}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.print()}
              className="min-h-10 gap-1.5 text-xs"
            >
              <Printer aria-hidden="true" className="size-3.5" />
              <span>Print Receipt</span>
            </Button>
          </div>
        </div>

        {/* Order Status Header */}
        <section
          aria-live="polite"
          className="rounded-2xl border border-border bg-card p-6 sm:p-8"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3.5">
              <div
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-full",
                  order.status === "pending_payment"
                    ? "bg-warning-soft text-warning"
                    : order.status === "cancelled"
                      ? "bg-destructive-soft text-destructive"
                      : "bg-accent-soft text-accent"
                )}
              >
                {order.status === "pending_payment" ? (
                  <AlertTriangle aria-hidden="true" className="size-5" />
                ) : order.status === "cancelled" ? (
                  <XCircle aria-hidden="true" className="size-5" />
                ) : (
                  <Package aria-hidden="true" className="size-5" />
                )}
              </div>

              <div className="space-y-1.5">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Order {order.orderNumber}
                </h1>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-foreground select-all">
                    {order.orderNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyOrderNumber()}
                    aria-label="Copy order number"
                    className="inline-flex min-h-8 items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground print:hidden"
                  >
                    {copied ? (
                      <>
                        <Check
                          aria-hidden="true"
                          className="size-3 text-success"
                        />
                        <span className="text-success">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy aria-hidden="true" className="size-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  <Badge variant={orderStatusMeta.variant}>
                    {orderStatusMeta.label}
                  </Badge>
                  <Badge variant={paymentStatusMeta.variant}>
                    {paymentStatusMeta.label}
                  </Badge>
                </div>

                <p className="text-sm text-muted-foreground">
                  {order.createdAt
                    ? `Placed on ${formatOrderDate(order.createdAt)} · ${order.country} (${order.currency})`
                    : `${order.country} (${order.currency})`}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-muted-foreground">Grand Total</p>
              <p className="text-2xl font-semibold text-foreground tabular-nums">
                {formatPrice(order.pricing.grandTotalAmount, order.currency)}
              </p>
            </div>
          </div>

          {/* Action Feedback */}
          {actionSuccess ? (
            <div className="mt-5">
              <StatusBanner variant="success">{actionSuccess}</StatusBanner>
            </div>
          ) : null}

          {actionError ? (
            <div className="mt-5">
              <StatusBanner variant="error">{actionError}</StatusBanner>
            </div>
          ) : null}

          {/* Pending Payment Recovery Actions */}
          {retryAllowed ? (
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border/70 pt-5 print:hidden">
              <Button
                type="button"
                size="lg"
                disabled={isPaymentBusy || cancelOrderMutation.isPending}
                onClick={() => void handleRetryPayment()}
                className="min-h-11 gap-2 text-sm font-semibold"
              >
                {isPaymentBusy ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    <span>Processing…</span>
                  </>
                ) : (
                  <>
                    <Lock aria-hidden="true" className="size-4" />
                    <span>
                      Complete Payment (
                      {formatPrice(
                        order.pricing.grandTotalAmount,
                        order.currency
                      )}
                      )
                    </span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={orderQuery.isFetching || isPaymentBusy}
                onClick={() => void orderQuery.refetch()}
                className="min-h-11 gap-2 text-sm"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={cn(
                    "size-4",
                    orderQuery.isFetching && "animate-spin"
                  )}
                />
                <span>Refresh Status</span>
              </Button>
            </div>
          ) : null}
        </section>

        {/* Two-Column Details */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Items, Timeline, Tracking, Cancellation */}
          <div className="space-y-6 lg:col-span-8">
            {/* Ordered Items */}
            <section
              aria-labelledby="order-items-heading"
              className="rounded-2xl border border-border bg-card p-5 sm:p-6"
            >
              <h2
                id="order-items-heading"
                className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
              >
                Items Ordered ({order.items.reduce((s, i) => s + i.quantity, 0)})
              </h2>

              <ul className="mt-4 divide-y divide-border/80">
                {order.items.map((item) => {
                  const variantLabel = formatOptionPairs(
                    item.optionValues,
                    item.variantTitle
                  );
                  const optimize = isNextOptimizedImageUrl(item.imageUrl);
                  const existingReview =
                    (item.productId
                      ? reviewsByProductId.get(item.productId)
                      : undefined) ??
                    (item.productSlug
                      ? reviewsBySlug.get(item.productSlug.toLowerCase())
                      : undefined) ??
                    null;
                  const reviewStatusMeta = existingReview
                    ? getReviewStatusMeta(existingReview.status)
                    : null;

                  return (
                    <li key={item.id} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                      <Link
                        href={localizePath(`/products/${item.productSlug}`, country)}
                        className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-border bg-surface-warm"
                      >
                        {item.imageUrl ? (
                          <Image
                            src={item.imageUrl}
                            alt={item.productName}
                            fill
                            sizes="80px"
                            unoptimized={!optimize}
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <ShoppingBag aria-hidden="true" className="size-5" />
                          </div>
                        )}
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={localizePath(
                                `/products/${item.productSlug}`,
                                country
                              )}
                              className="text-sm font-semibold text-foreground hover:text-accent"
                            >
                              {item.productName}
                            </Link>
                            {variantLabel ? (
                              <p className="mt-0.5 text-xs text-muted-foreground">
                                {variantLabel}
                              </p>
                            ) : null}
                            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
                              SKU: {item.sku} · Qty {item.quantity}
                            </p>
                            {isDeliveredOrder && item.productSlug ? (
                              <div className="mt-2 flex flex-wrap items-center gap-2 print:hidden">
                                {existingReview && reviewStatusMeta ? (
                                  <>
                                    <Badge variant={reviewStatusMeta.variant}>
                                      {reviewStatusMeta.label}
                                    </Badge>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReviewSubmitError(null);
                                        setReviewTarget({
                                          productSlug: item.productSlug,
                                          productName: item.productName,
                                          imageUrl: item.imageUrl,
                                          existingReview,
                                        });
                                      }}
                                      className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                                    >
                                      <Pencil
                                        aria-hidden="true"
                                        className="size-3.5"
                                      />
                                      <span>Edit Review</span>
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReviewSubmitError(null);
                                      setReviewTarget({
                                        productSlug: item.productSlug,
                                        productName: item.productName,
                                        imageUrl: item.imageUrl,
                                        existingReview: null,
                                      });
                                    }}
                                    className="inline-flex min-h-8 items-center gap-1 text-xs font-medium text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                                  >
                                    <Star
                                      aria-hidden="true"
                                      className="size-3.5 fill-accent text-accent"
                                    />
                                    <span>Write a Review</span>
                                  </button>
                                )}
                              </div>
                            ) : null}
                          </div>

                          <div className="text-right tabular-nums">
                            <p className="text-sm font-semibold text-foreground">
                              {formatPrice(item.lineTotal, order.currency)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatPrice(
                                item.unitEffectivePrice,
                                order.currency
                              )}{" "}
                              each
                            </p>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Tracking Details (when available) */}
            {order.tracking.courierName ||
            order.tracking.awbNumber ||
            hasSafeTrackingUrl ? (
              <section
                aria-labelledby="order-tracking-heading"
                className="rounded-2xl border border-border bg-card p-5 sm:p-6"
              >
                <div className="flex items-center gap-2.5">
                  <Truck aria-hidden="true" className="size-5 text-accent" />
                  <h2
                    id="order-tracking-heading"
                    className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
                  >
                    Shipment Tracking
                  </h2>
                </div>
                <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  {order.tracking.courierName ? (
                    <div>
                      <dt className="text-xs text-muted-foreground">Courier</dt>
                      <dd className="font-medium text-foreground">
                        {order.tracking.courierName}
                      </dd>
                    </div>
                  ) : null}
                  {order.tracking.awbNumber ? (
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        Tracking / AWB Number
                      </dt>
                      <dd className="font-mono font-medium text-foreground select-all">
                        {order.tracking.awbNumber}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                {hasSafeTrackingUrl && order.tracking.trackingUrl ? (
                  <a
                    href={order.tracking.trackingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "mt-4 min-h-10 gap-1.5"
                    )}
                  >
                    <span>Track Shipment</span>
                    <ExternalLink aria-hidden="true" className="size-3.5" />
                  </a>
                ) : null}
              </section>
            ) : null}

            {/* Cancellation Details (if cancelled) */}
            {order.cancellation ? (
              <StatusBanner variant="error" title="Order Cancelled">
                <p>
                  {order.cancellation.reason || "This order was cancelled."}
                  {order.cancellation.cancelledAt
                    ? ` (${formatOrderDate(order.cancellation.cancelledAt)})`
                    : ""}
                </p>
                {order.paymentStatus === "refund_pending" ? (
                  <p className="mt-1">
                    Your refund of{" "}
                    {formatPrice(
                      order.payment.refundAmount ??
                        order.pricing.grandTotalAmount,
                      order.currency
                    )}{" "}
                    is pending processing.
                  </p>
                ) : order.paymentStatus === "refunded" ? (
                  <p className="mt-1">
                    Refund of{" "}
                    {formatPrice(
                      order.payment.refundAmount ??
                        order.pricing.grandTotalAmount,
                      order.currency
                    )}{" "}
                    has been completed
                    {order.payment.razorpayRefundId
                      ? ` (Ref: ${order.payment.razorpayRefundId})`
                      : ""}
                    .
                  </p>
                ) : null}
              </StatusBanner>
            ) : null}

            {/* What Happens Next (for active/confirmed orders) */}
            {order.status !== "cancelled" && order.status !== "delivered" ? (
              <section
                aria-labelledby="order-next-steps-heading"
                className="rounded-2xl border border-border bg-surface-subtle/50 p-5 sm:p-6"
              >
                <h2
                  id="order-next-steps-heading"
                  className="text-base font-semibold tracking-tight text-foreground sm:text-lg"
                >
                  What Happens Next
                </h2>
                <ol className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted-foreground">
                  <li>
                    <span className="font-semibold text-foreground">
                      1. Quality Check & Packing:
                    </span>{" "}
                    Our team inspects and carefully packs each piece with any
                    included certificates.
                  </li>
                  <li>
                    <span className="font-semibold text-foreground">
                      2. Dispatch & Tracking:
                    </span>{" "}
                    Once shipped, courier and AWB tracking details will appear
                    right on this page and in your email.
                  </li>
                  <li>
                    <span className="font-semibold text-foreground">
                      3. Support Anytime:
                    </span>{" "}
                    Questions about this order? Email{" "}
                    <a
                      href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent(`Order ${order.orderNumber}`)}`}
                      className="font-medium text-primary underline underline-offset-2 hover:text-accent"
                    >
                      {siteConfig.supportEmail}
                    </a>{" "}
                    with your order number.
                  </li>
                </ol>
              </section>
            ) : null}
          </div>

          {/* Right Column: Pricing Summary, Address, Payment, Self-Cancel */}
          <aside className="space-y-6 lg:col-span-4">
            {/* Pricing Breakdown */}
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
              <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                Payment Summary
              </h2>

              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatPrice(order.pricing.subtotalAmount, order.currency)}
                  </dd>
                </div>

                {Number(order.pricing.discountAmount) > 0 ? (
                  <div className="flex items-baseline justify-between gap-4 text-success">
                    <dt>
                      Coupon
                      {order.couponCode ? ` (${order.couponCode})` : ""}
                    </dt>
                    <dd className="font-medium tabular-nums">
                      -
                      {formatPrice(order.pricing.discountAmount, order.currency)}
                    </dd>
                  </div>
                ) : null}

                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground">Shipping</dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {Number(order.pricing.shippingAmount) === 0
                      ? "Free"
                      : formatPrice(
                          order.pricing.shippingAmount,
                          order.currency
                        )}
                  </dd>
                </div>

                {Number(order.pricing.taxAmount) > 0 ? (
                  <div className="flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
                    <dt>
                      Included{" "}
                      {(() => {
                        const labels = Array.from(
                          new Set(
                            order.items
                              .map((item) => item.taxLabel?.trim())
                              .filter(Boolean)
                          )
                        );
                        return labels.length === 1
                          ? labels[0]
                          : order.country === "IN"
                            ? "GST"
                            : "Tax";
                      })()}
                    </dt>
                    <dd className="tabular-nums">
                      {formatPrice(order.pricing.taxAmount, order.currency)}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <Separator className="my-4" />

              <div className="flex items-baseline justify-between gap-4 tabular-nums">
                <span className="text-base font-semibold text-foreground">
                  Grand Total
                </span>
                <span className="text-xl font-semibold text-foreground">
                  {formatPrice(order.pricing.grandTotalAmount, order.currency)}
                </span>
              </div>

              {order.payment.razorpayPaymentId ? (
                <p className="mt-3 border-t border-border/70 pt-3 font-mono text-[11px] text-muted-foreground">
                  Payment ID: {order.payment.razorpayPaymentId}
                </p>
              ) : null}

              {order.invoice?.invoiceNumber ? (
                <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
                  Invoice: {order.invoice.invoiceNumber}
                </p>
              ) : !invoiceAvailable ? (
                <p className="mt-3 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                  Your official invoice will be issued automatically once
                  payment is confirmed.
                </p>
              ) : null}
            </div>

            {/* Shipping Address Snapshot */}
            {order.shippingAddress ? (
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <MapPin aria-hidden="true" className="size-4 text-accent" />
                  <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                    Shipping Address
                  </h2>
                </div>
                <div className="mt-3 space-y-1 text-xs leading-relaxed text-muted-foreground">
                  <p className="text-sm font-semibold text-foreground">
                    {order.shippingAddress.fullName}
                  </p>
                  <p>
                    {order.shippingAddress.addressLine1}
                    {order.shippingAddress.addressLine2
                      ? `, ${order.shippingAddress.addressLine2}`
                      : ""}
                  </p>
                  {order.shippingAddress.landmark ? (
                    <p>Landmark: {order.shippingAddress.landmark}</p>
                  ) : null}
                  <p>
                    {[
                      order.shippingAddress.city,
                      order.shippingAddress.district &&
                      order.shippingAddress.district !==
                        order.shippingAddress.city
                        ? order.shippingAddress.district
                        : null,
                      order.shippingAddress.state,
                    ]
                      .filter(Boolean)
                      .join(", ")}{" "}
                    {order.shippingAddress.postalCode}
                  </p>
                  <p className="pt-1 font-medium text-foreground tabular-nums">
                    {order.shippingAddress.phone}
                  </p>
                </div>

                {order.customerNotes ? (
                  <div className="mt-3 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      Delivery Note:{" "}
                    </span>
                    {order.customerNotes}
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Pre-Shipment Self-Cancellation */}
            {cancelAllowed ? (
              <div className="rounded-2xl border border-border bg-card p-5 print:hidden">
                {!showCancelForm ? (
                  <div className="space-y-2.5">
                    <p className="text-xs text-muted-foreground">
                      Need to change your order? You can cancel before
                      processing begins.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isPaymentBusy}
                      onClick={() => setShowCancelForm(true)}
                      className="min-h-10 w-full gap-1.5 text-destructive hover:border-destructive/40 hover:bg-destructive-soft hover:text-destructive"
                    >
                      <XCircle aria-hidden="true" className="size-4" />
                      <span>Cancel Order</span>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold text-foreground">
                      Cancel Order {order.orderNumber}?
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {order.paymentStatus === "paid"
                        ? "Stock will be restored and your payment will be marked for refund."
                        : "Reserved stock and any applied coupon will be released immediately."}
                    </p>
                    <textarea
                      rows={2}
                      maxLength={255}
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Optional reason for cancellation…"
                      className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={cancelOrderMutation.isPending}
                        onClick={() => void handleConfirmCancel()}
                        className="min-h-10 flex-1"
                      >
                        {cancelOrderMutation.isPending
                          ? "Cancelling…"
                          : "Confirm Cancel"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={cancelOrderMutation.isPending}
                        onClick={() => {
                          setShowCancelForm(false);
                          setCancelReason("");
                        }}
                        className="min-h-10"
                      >
                        Keep Order
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {/* Primary Post-Purchase CTA */}
            <Link
              href={localizePath("/products", country)}
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-12 w-full gap-2 text-sm font-semibold print:hidden"
              )}
            >
              <span>Continue Shopping</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </aside>
        </div>
      </div>

      {invoiceAvailable ? (
        <OrderInvoiceModal
          isOpen={isInvoiceModalOpen}
          orderNumber={order.orderNumber}
          onClose={() => setIsInvoiceModalOpen(false)}
        />
      ) : null}

      <Dialog
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => {
          if (!open && !isReviewSubmitting) {
            setReviewTarget(null);
            setReviewSubmitError(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto p-6 sm:max-w-xl">
          {reviewTarget ? (
            <>
              <DialogHeader className="pr-8">
                <div className="flex items-center gap-3">
                  {reviewTarget.imageUrl ? (
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-warm">
                      <Image
                        src={reviewTarget.imageUrl}
                        alt={reviewTarget.productName}
                        fill
                        sizes="48px"
                        unoptimized={
                          !isNextOptimizedImageUrl(reviewTarget.imageUrl)
                        }
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="min-w-0 space-y-1">
                    <DialogTitle className="text-lg font-semibold text-foreground">
                      {reviewTarget.existingReview
                        ? "Edit Your Review"
                        : "Write a Review"}
                    </DialogTitle>
                    <DialogDescription className="truncate text-xs text-muted-foreground">
                      {reviewTarget.productName} ·{" "}
                      {reviewTarget.existingReview
                        ? "Updates return your review to Pending Review for re-moderation."
                        : "Verified buyer reviews are moderated before appearing publicly."}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <ReviewForm
                key={
                  reviewTarget.existingReview?.id ?? reviewTarget.productSlug
                }
                embedded
                mode={reviewTarget.existingReview ? "edit" : "create"}
                productName={reviewTarget.productName}
                initialReview={reviewTarget.existingReview}
                isSubmitting={isReviewSubmitting}
                submitError={reviewSubmitError}
                onSubmit={handleSubmitOrderReview}
                onCancel={() => {
                  setReviewTarget(null);
                  setReviewSubmitError(null);
                }}
              />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </Container>
  );
}
