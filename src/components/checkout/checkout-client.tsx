"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from "lucide-react";
import { checkoutApi } from "@/lib/api/checkout.api";
import {
  buildBuyNowCheckoutPath,
  clearBuyNowItem,
  getBuyNowServerSnapshot,
  getBuyNowSnapshot,
  subscribeBuyNow,
  type CheckoutMode,
} from "@/lib/buy-now";
import {
  buildThankYouPath,
  calculateEstimatedShipping,
  parseCheckoutError,
} from "@/lib/checkout-helpers";
import { formatPrice } from "@/lib/format";
import {
  getCurrencyForCountry,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { openRazorpayCheckout } from "@/lib/razorpay";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import { useAuthSession } from "@/hooks/use-auth";
import { useCartActions, useCartLiveItems } from "@/hooks/use-cart";
import {
  useCancelOrderMutation,
  useCreateOrderMutation,
  useRetryPaymentMutation,
  useShippingConfigQuery,
  useVerifyPaymentMutation,
} from "@/hooks/use-checkout";
import { useCartCoupon, usePublicCoupons } from "@/hooks/use-coupons";
import { useAddressesQuery } from "@/hooks/use-profile";
import type { CustomerUser } from "@/types/auth";
import type {
  OrderDetail,
  RazorpayCheckoutPayload,
} from "@/types/order";
import type { CustomerAddress } from "@/types/profile";
import { AddressFormDrawer } from "@/components/account/address-form-drawer";
import { CheckoutAddressStep } from "@/components/checkout/checkout-address-step";
import { CheckoutDeliverySection } from "@/components/checkout/checkout-delivery-section";
import { CheckoutOrderSummary } from "@/components/checkout/checkout-order-summary";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export interface CheckoutClientProps {
  country: MarketCountry;
  mode?: CheckoutMode;
  initialUser: CustomerUser | null;
  initialSuspended?: boolean;
}

type PaymentStage =
  | "idle"
  | "creating"
  | "awaiting_gateway"
  | "verifying"
  | "retrying"
  | "checking_status"
  | "cancelling";

function CheckoutSkeleton() {
  return (
    <Container className="py-8 sm:py-12">
      <div aria-busy="true" aria-label="Loading checkout" className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-9 w-44" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Skeleton className="h-52 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
          </div>
          <div className="lg:col-span-5">
            <Skeleton className="h-88 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </Container>
  );
}

export function CheckoutClient({
  country,
  mode = "cart",
  initialUser,
  initialSuspended = false,
}: CheckoutClientProps) {
  const router = useRouter();
  const currency = getCurrencyForCountry(country);
  const isBuyNow = mode === "buy-now";
  const checkoutPath = isBuyNow
    ? buildBuyNowCheckoutPath(country)
    : localizePath("/checkout", country);

  const {
    user: ctxUser,
    status: ctxStatus,
    suspendedMessage,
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

  // 1. Sync SSR-verified user into Redux authSlice once
  useEffect(() => {
    if (!initialUser || syncedInitialUserIdRef.current === initialUser.id) {
      return;
    }
    syncedInitialUserIdRef.current = initialUser.id;
    setAuthenticatedUser(initialUser);
  }, [initialUser, setAuthenticatedUser]);

  const isSessionResolved =
    Boolean(initialUser || initialSuspended) ||
    recoveryDone ||
    ctxStatus === "unauthenticated";

  // 2. Single-shot silent refresh recovery if SSR lacked readable access cookie
  //    and client auth state is not already known to be unauthenticated
  useEffect(() => {
    if (initialUser || initialSuspended || ctxStatus === "unauthenticated") {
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
  }, [ctxStatus, initialUser, initialSuspended, restoreSession]);

  // 3. Redirect unauthenticated visitors to login preserving checkout mode
  useEffect(() => {
    if (initialUser || initialSuspended || !isSessionResolved) {
      return;
    }
    if (!ctxUser && !isSuspended && ctxStatus === "unauthenticated") {
      const loginPath = localizePath("/login", country);
      router.replace(`${loginPath}?next=${encodeURIComponent(checkoutPath)}`);
    }
  }, [
    checkoutPath,
    country,
    ctxStatus,
    ctxUser,
    initialSuspended,
    initialUser,
    isSessionResolved,
    isSuspended,
    router,
  ]);

  // Cart / Buy Now & Live Catalog Hydration
  const { clearCart } = useCartActions(country);
  const buyNowSnapshot = useSyncExternalStore(
    subscribeBuyNow,
    getBuyNowSnapshot,
    getBuyNowServerSnapshot
  );
  const buyNowItem =
    isBuyNow && buyNowSnapshot?.country === country ? buyNowSnapshot : null;
  const buyNowEntries = useMemo(
    () => (buyNowItem ? [buyNowItem] : []),
    [buyNowItem]
  );

  const {
    isHydrated: isCartHydrated,
    entries,
    resolvedItems,
    summary,
    isLoadingInitial,
    hasNetworkError,
    refetchAll,
  } = useCartLiveItems(country, {
    enabled: isAuthReady && (!isBuyNow || buyNowSnapshot !== undefined),
    overrideEntries: isBuyNow ? buyNowEntries : undefined,
  });

  const isHydrated = isBuyNow ? buyNowSnapshot !== undefined : isCartHydrated;

  const purchasableItems = useMemo(
    () => resolvedItems.filter((item) => item.status === "available"),
    [resolvedItems]
  );

  // Saved Addresses (filtered to active checkout country)
  const addressesQuery = useAddressesQuery({
    country,
    enabled: isAuthReady,
  });
  const addresses = useMemo(
    () => addressesQuery.data ?? [],
    [addressesQuery.data]
  );

  // Public Shipping Config & Coupons
  const shippingQuery = useShippingConfigQuery(country, {
    enabled: isAuthReady,
  });
  const shippingConfig = shippingQuery.data?.shipping ?? null;

  const hasActiveCart =
    isAuthReady && isHydrated && entries.length > 0 && !isLoadingInitial;

  const publicCouponsQuery = usePublicCoupons(country, {
    enabled: hasActiveCart,
  });

  const cartCoupon = useCartCoupon(country, resolvedItems, {
    enabled: hasActiveCart,
    ephemeral: isBuyNow,
  });

  // Mutations
  const createOrderMutation = useCreateOrderMutation();
  const verifyPaymentMutation = useVerifyPaymentMutation();
  const retryPaymentMutation = useRetryPaymentMutation();
  const cancelOrderMutation = useCancelOrderMutation();

  // Checkout UI State
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(
    null
  );
  const [customerNotes, setCustomerNotes] = useState("");
  const [isAddressDrawerOpen, setIsAddressDrawerOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(
    null
  );
  const [addressFeedback, setAddressFeedback] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [paymentStage, setPaymentStage] = useState<PaymentStage>("idle");

  // Pending-payment order held after `create-order` succeeds so dismiss/failure never duplicates orders
  const [pendingOrder, setPendingOrder] = useState<OrderDetail | null>(null);
  const [pendingNotice, setPendingNotice] = useState<string | null>(null);
  const [confirmCancelPending, setConfirmCancelPending] = useState(false);

  // Derive active address selection without setState-in-effect
  const effectiveSelectedAddressId = useMemo(() => {
    if (
      selectedAddressId &&
      addresses.some((addr) => addr.id === selectedAddressId)
    ) {
      return selectedAddressId;
    }
    const defaultAddr = addresses.find((addr) => addr.isDefault);
    return defaultAddr?.id ?? addresses[0]?.id ?? null;
  }, [addresses, selectedAddressId]);

  const displaySubtotal = cartCoupon.validatedSubtotal ?? summary.subtotal;
  const payableSubtotal = cartCoupon.payableSubtotal ?? summary.subtotal;

  const shippingSummary = useMemo(
    () => calculateEstimatedShipping(payableSubtotal, shippingConfig),
    [payableSubtotal, shippingConfig]
  );

  const isShippingReady = Boolean(shippingConfig?.isActive) && !shippingQuery.isError;
  const shippingErrorMessage = shippingQuery.isError
    ? parseCheckoutError(shippingQuery.error, currency).message
    : null;

  const isBusy = paymentStage !== "idle";

  const canPlaceOrder = Boolean(
    isAuthReady &&
      !isLoadingInitial &&
      !hasNetworkError &&
      purchasableItems.length > 0 &&
      summary.unavailableCount === 0 &&
      effectiveSelectedAddressId &&
      isShippingReady &&
      !cartCoupon.isApplying &&
      !cartCoupon.isRevalidating
  );

  function clearCheckoutSource() {
    if (isBuyNow) {
      clearBuyNowItem();
    } else {
      clearCart();
    }
  }

  async function launchRazorpayFlow(
    order: OrderDetail,
    razorpay: RazorpayCheckoutPayload
  ) {
    setPaymentStage("awaiting_gateway");
    setCheckoutError(null);
    setPendingNotice(null);

    try {
      const outcome = await openRazorpayCheckout({
        orderNumber: order.orderNumber,
        razorpay,
      });

      if (outcome.status === "paid") {
        setPaymentStage("verifying");
        try {
          const verified = await verifyPaymentMutation.mutateAsync({
            orderNumber: order.orderNumber,
            razorpayOrderId: outcome.response.razorpay_order_id,
            razorpayPaymentId: outcome.response.razorpay_payment_id,
            razorpaySignature: outcome.response.razorpay_signature,
          });
          clearCheckoutSource();
          setPaymentStage("idle");
          router.replace(buildThankYouPath(country, verified.order.orderNumber));
          return;
        } catch (verifyErr) {
          const parsed = parseCheckoutError(verifyErr, currency);
          setPendingNotice(
            `${parsed.message} Your payment may already be processing—click "Check Payment Status" or view your order.`
          );
          setPaymentStage("idle");
          return;
        }
      }

      if (outcome.status === "failed") {
        setPendingNotice(outcome.message);
        setPaymentStage("idle");
        return;
      }

      // Dismissed by customer
      setPendingNotice(
        `Payment was not completed for order ${order.orderNumber}. Your items remain reserved—you can retry payment or cancel this order below.`
      );
      setPaymentStage("idle");
    } catch (gatewayErr) {
      const parsed = parseCheckoutError(gatewayErr, currency);
      setPendingNotice(parsed.message);
      setPaymentStage("idle");
    }
  }

  async function handlePlaceOrder() {
    if (!canPlaceOrder || !effectiveSelectedAddressId || isBusy) {
      return;
    }

    setCheckoutError(null);
    setAddressFeedback(null);
    setPaymentStage("creating");

    try {
      const created = await createOrderMutation.mutateAsync({
        country,
        addressId: effectiveSelectedAddressId,
        couponCode:
          cartCoupon.appliedCoupon?.code ?? cartCoupon.appliedCouponCode ?? null,
        customerNotes: customerNotes.trim() || null,
        items: purchasableItems.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity,
        })),
      });

      setPendingOrder(created.order);
      await launchRazorpayFlow(created.order, created.razorpay);
    } catch (error) {
      const parsed = parseCheckoutError(error, currency);
      setCheckoutError(parsed.message);
      setPaymentStage("idle");

      if (parsed.isAuthError) {
        const loginPath = localizePath("/login", country);
        router.replace(`${loginPath}?next=${encodeURIComponent(checkoutPath)}`);
        return;
      }

      if (parsed.requiresCartRefresh) {
        void refetchAll();
      }
    }
  }

  async function handleRetryPendingPayment() {
    if (!pendingOrder || isBusy) {
      return;
    }
    setPaymentStage("retrying");
    setPendingNotice(null);

    try {
      const retried = await retryPaymentMutation.mutateAsync(
        pendingOrder.orderNumber
      );
      setPendingOrder(retried.order);
      await launchRazorpayFlow(retried.order, retried.razorpay);
    } catch (error) {
      const parsed = parseCheckoutError(error, currency);
      if (parsed.code === "ORDER_ALREADY_PAID") {
        clearCheckoutSource();
        router.replace(buildThankYouPath(country, pendingOrder.orderNumber));
        return;
      }
      setPendingNotice(parsed.message);
      setPaymentStage("idle");
    }
  }

  async function handleCheckPendingStatus() {
    if (!pendingOrder || isBusy) {
      return;
    }
    setPaymentStage("checking_status");
    setPendingNotice(null);

    try {
      const { order } = await checkoutApi.getOrderByNumber(
        pendingOrder.orderNumber
      );
      setPendingOrder(order);
      if (order.paymentStatus === "paid" || order.status === "confirmed") {
        clearCheckoutSource();
        router.replace(buildThankYouPath(country, order.orderNumber));
        return;
      }
      setPendingNotice(
        "Payment is still pending. You can retry payment now or cancel this order."
      );
    } catch (error) {
      setPendingNotice(parseCheckoutError(error, currency).message);
    } finally {
      setPaymentStage("idle");
    }
  }

  async function handleCancelPendingOrder() {
    if (!pendingOrder || isBusy) {
      return;
    }
    setPaymentStage("cancelling");
    setPendingNotice(null);

    try {
      const { order } = await cancelOrderMutation.mutateAsync({
        orderNumber: pendingOrder.orderNumber,
        payload: { reason: "Cancelled by customer during checkout." },
      });
      setPaymentStage("idle");
      router.replace(
        localizePath(`/orders/${encodeURIComponent(order.orderNumber)}`, country)
      );
    } catch (error) {
      setPendingNotice(parseCheckoutError(error, currency).message);
      setPaymentStage("idle");
      setConfirmCancelPending(false);
    }
  }

  const submittingLabel =
    paymentStage === "creating"
      ? "Creating order…"
      : paymentStage === "awaiting_gateway"
        ? "Awaiting Razorpay…"
        : paymentStage === "verifying"
          ? "Confirming payment…"
          : "Processing…";

  // Suspended Account State
  if (isSuspended) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto max-w-xl">
          <StatusBanner variant="error" title="Account Suspended">
            <p>
              {suspendedMessage ||
                "Your account is currently suspended and cannot place orders. Please contact customer support for assistance."}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href={`mailto:${siteConfig.supportEmail}`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                Contact Support
              </a>
              <Link
                href={localizePath("/", country)}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                Return Home
              </Link>
            </div>
          </StatusBanner>
        </div>
      </Container>
    );
  }

  // Waiting for Auth Recovery or Initial Cart Hydration
  if (!isAuthReady || (!pendingOrder && (!isHydrated || (entries.length > 0 && isLoadingInitial)))) {
    return <CheckoutSkeleton />;
  }

  // Pending Order Recovery State (after `create-order` succeeded & cart was cleared)
  if (pendingOrder) {
    return (
      <Container className="py-10 sm:py-14">
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="rounded-2xl border border-warning/35 bg-card p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-warning-soft text-warning">
                <AlertTriangle aria-hidden="true" className="size-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Complete Your Payment
                </h1>
                <p className="text-sm text-muted-foreground">
                  Order{" "}
                  <span className="font-mono font-semibold text-foreground">
                    {pendingOrder.orderNumber}
                  </span>{" "}
                  has been created for{" "}
                  <span className="font-semibold text-foreground tabular-nums">
                    {formatPrice(
                      pendingOrder.pricing.grandTotalAmount,
                      pendingOrder.currency
                    )}
                  </span>
                  . Your items are reserved while payment is pending.
                </p>
              </div>
            </div>

            {pendingNotice ? (
              <div className="mt-5">
                <StatusBanner variant="warning">{pendingNotice}</StatusBanner>
              </div>
            ) : null}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button
                type="button"
                size="lg"
                disabled={isBusy}
                onClick={() => void handleRetryPendingPayment()}
                className="h-12 flex-1 gap-2 text-sm font-semibold"
              >
                {paymentStage === "retrying" ||
                paymentStage === "awaiting_gateway" ||
                paymentStage === "verifying" ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    <span>
                      {paymentStage === "verifying"
                        ? "Confirming payment…"
                        : "Opening Razorpay…"}
                    </span>
                  </>
                ) : (
                  <>
                    <Lock aria-hidden="true" className="size-4" />
                    <span>
                      Retry Payment (
                      {formatPrice(
                        pendingOrder.pricing.grandTotalAmount,
                        pendingOrder.currency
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
                disabled={isBusy}
                onClick={() => void handleCheckPendingStatus()}
                className="h-12 gap-2 text-sm"
              >
                {paymentStage === "checking_status" ? (
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                ) : (
                  <RefreshCw aria-hidden="true" className="size-4" />
                )}
                <span>Check Payment Status</span>
              </Button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <Link
                href={localizePath(
                  `/orders/${encodeURIComponent(pendingOrder.orderNumber)}`,
                  country
                )}
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:text-accent hover:underline"
              >
                <span>View Order Details</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>

              {!confirmCancelPending ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isBusy}
                  onClick={() => setConfirmCancelPending(true)}
                  className="min-h-10 gap-1.5 text-destructive hover:bg-destructive-soft hover:text-destructive"
                >
                  <XCircle aria-hidden="true" className="size-4" />
                  <span>Cancel Order</span>
                </Button>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive-soft/70 px-3 py-1.5">
                  <span className="text-xs font-medium text-foreground">
                    Cancel & release stock?
                  </span>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => void handleCancelPendingOrder()}
                  >
                    {paymentStage === "cancelling" ? "Cancelling…" : "Confirm"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => setConfirmCancelPending(false)}
                  >
                    Keep
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </Container>
    );
  }

  // Empty Checkout State
  if (entries.length === 0) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto max-w-xl">
          <EmptyState
            icon={<ShoppingBag aria-hidden="true" className="size-6" />}
            title={isBuyNow ? "No Buy Now item selected" : "Your cart is empty"}
            description={
              isBuyNow
                ? "Select a product and click Buy Now to check out directly without modifying your cart."
                : "Add gemstones, Rudraksha, bracelets, or sacred essentials to your cart before proceeding to checkout."
            }
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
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
                <Link
                  href={localizePath("/account?tab=orders", country)}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "min-h-11"
                  )}
                >
                  View My Orders
                </Link>
              </div>
            }
          />
        </div>
      </Container>
    );
  }

  return (
    <>
      <Container className="py-8 pb-28 sm:py-12 lg:pb-16">
        <div className="space-y-6">
          {/* Checkout Header */}
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-5">
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Checkout
              </h1>
              {sessionUser?.email ? (
                <p className="text-sm text-muted-foreground">
                  {sessionUser.email}
                </p>
              ) : null}
            </div>

            <Link
              href={
                isBuyNow && buyNowItem
                  ? localizePath(
                      `/products/${buyNowItem.slug}?variant=${encodeURIComponent(buyNowItem.variantId)}`,
                      country
                    )
                  : localizePath("/products", country)
              }
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:text-accent hover:underline"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span>{isBuyNow ? "Back to Product" : "Continue Shopping"}</span>
            </Link>
          </div>

          {/* Alerts */}
          {addressFeedback ? (
            <StatusBanner variant="success">{addressFeedback}</StatusBanner>
          ) : null}

          {checkoutError ? (
            <StatusBanner variant="error" title="Could not complete checkout">
              {checkoutError}
            </StatusBanner>
          ) : null}

          {hasNetworkError ? (
            <StatusBanner
              variant="warning"
              title="Unable to verify live cart pricing and stock"
            >
              <p>
                Please refresh live availability before placing your order.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refetchAll()}
                className="mt-2.5"
              >
                Retry Verification
              </Button>
            </StatusBanner>
          ) : null}

          {summary.unavailableCount > 0 ? (
            <StatusBanner
              variant="warning"
              title={
                isBuyNow
                  ? "This item is currently unavailable"
                  : "Remove unavailable items before paying"
              }
            >
              {isBuyNow ? (
                <>
                  This selected piece is currently out of stock or unavailable
                  in {country}. Return to the product page to choose another
                  available option.
                </>
              ) : (
                <>
                  {summary.unavailableCount}{" "}
                  {summary.unavailableCount === 1 ? "item" : "items"} in your
                  cart {summary.unavailableCount === 1 ? "is" : "are"} out of
                  stock or unavailable in {country}. Open your Cart Drawer from
                  the header to remove{" "}
                  {summary.unavailableCount === 1 ? "it" : "them"} before
                  placing your order.
                </>
              )}
            </StatusBanner>
          ) : null}

          {/* Two-Column Checkout Grid */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Mobile Collapsible Order Summary sits on top via CSS order */}
            <div className="order-1 lg:order-2 lg:col-span-5">
              <CheckoutOrderSummary
                country={country}
                currency={currency}
                purchasableItems={purchasableItems}
                purchasableItemCount={summary.purchasableItemCount}
                subtotal={displaySubtotal}
                productSavings={summary.totalSavings}
                shippingSummary={shippingSummary}
                isShippingReady={isShippingReady}
                missingAddress={
                  !addressesQuery.isPending && !effectiveSelectedAddressId
                }
                canPlaceOrder={canPlaceOrder}
                isSubmitting={isBusy}
                submittingLabel={submittingLabel}
                onPlaceOrder={() => void handlePlaceOrder()}
                couponProps={{
                  appliedCouponCode: cartCoupon.appliedCouponCode,
                  appliedCoupon: cartCoupon.appliedCoupon,
                  discountAmount: cartCoupon.discountAmount,
                  isApplying: cartCoupon.isApplying,
                  applyingCode: cartCoupon.applyingCode,
                  isRevalidating: cartCoupon.isRevalidating,
                  applyError: cartCoupon.applyError,
                  networkValidationError: cartCoupon.networkValidationError,
                  couponNotice: cartCoupon.couponNotice,
                  publicCoupons: publicCouponsQuery.data?.items ?? [],
                  isLoadingPublicCoupons: publicCouponsQuery.isPending,
                  hasPublicCouponsError: publicCouponsQuery.isError,
                  onApplyCoupon: cartCoupon.applyCoupon,
                  onRemoveCoupon: cartCoupon.removeCoupon,
                  onClearApplyError: cartCoupon.clearApplyError,
                  onDismissNotice: cartCoupon.dismissNotice,
                  onRetryValidation: cartCoupon.retryValidation,
                  onRetryPublicCoupons: () => void publicCouponsQuery.refetch(),
                }}
              />
            </div>

            {/* Main Checkout Steps */}
            <div className="order-2 space-y-6 lg:order-1 lg:col-span-7">
              <CheckoutAddressStep
                country={country}
                addresses={addresses}
                selectedAddressId={effectiveSelectedAddressId}
                isLoading={addressesQuery.isPending}
                isError={addressesQuery.isError}
                disabled={isBusy}
                onSelectAddress={(id) => {
                  setSelectedAddressId(id);
                  setCheckoutError(null);
                }}
                onAddAddress={() => {
                  setEditingAddress(null);
                  setIsAddressDrawerOpen(true);
                }}
                onEditAddress={(address) => {
                  setEditingAddress(address);
                  setIsAddressDrawerOpen(true);
                }}
                onRetry={() => void addressesQuery.refetch()}
              />

              <CheckoutDeliverySection
                country={country}
                currency={currency}
                shippingConfig={shippingConfig}
                shippingSummary={shippingSummary}
                isLoadingShipping={shippingQuery.isPending}
                isShippingError={shippingQuery.isError}
                shippingErrorMessage={shippingErrorMessage}
                customerNotes={customerNotes}
                disabled={isBusy}
                onNotesChange={setCustomerNotes}
                onRetryShipping={() => void shippingQuery.refetch()}
              />
            </div>
          </div>
        </div>
      </Container>

      {/* Mobile Sticky Bottom Pay Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(26,35,50,0.16)] backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">
              Total ({summary.purchasableItemCount}{" "}
              {summary.purchasableItemCount === 1 ? "item" : "items"})
            </p>
            <p className="truncate text-lg font-semibold text-foreground tabular-nums">
              {formatPrice(shippingSummary.grandTotal, currency)}
            </p>
          </div>
          {!addressesQuery.isPending && !effectiveSelectedAddressId ? (
            <Button
              type="button"
              size="lg"
              disabled={isBusy}
              onClick={() => {
                setEditingAddress(null);
                setIsAddressDrawerOpen(true);
              }}
              className="min-h-11 shrink-0 gap-1.5 px-5 text-xs font-semibold"
            >
              <Plus aria-hidden="true" className="size-3.5" />
              <span>Add Address</span>
            </Button>
          ) : (
            <Button
              type="button"
              size="lg"
              disabled={!canPlaceOrder || isBusy}
              onClick={() => void handlePlaceOrder()}
              className="min-h-11 shrink-0 gap-1.5 px-5 text-xs font-semibold"
            >
              {isBusy ? (
                <>
                  <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                  <span>{submittingLabel}</span>
                </>
              ) : (
                <>
                  <Lock aria-hidden="true" className="size-3.5" />
                  <span>Pay Now</span>
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Reused Address Form Drawer locked to current checkout region */}
      <AddressFormDrawer
        isOpen={isAddressDrawerOpen}
        onClose={() => {
          setIsAddressDrawerOpen(false);
          setEditingAddress(null);
        }}
        editingAddress={editingAddress}
        defaultCountry={country}
        lockedCountry={country}
        defaultFullName={sessionUser?.fullName}
        defaultPhone={sessionUser?.phone}
        isFirstAddress={addresses.length === 0}
        onSaved={(message, savedAddress) => {
          setAddressFeedback(message);
          if (savedAddress?.id) {
            setSelectedAddressId(savedAddress.id);
          }
        }}
      />
    </>
  );
}
