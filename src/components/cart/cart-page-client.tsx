"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  RotateCcw,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { formatCartTaxSummary } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { localizePath, type MarketCountry } from "@/lib/market";
import { cn } from "@/lib/utils";
import { useCartActions, useCartLiveItems } from "@/hooks/use-cart";
import { useCartCoupon, usePublicCoupons } from "@/hooks/use-coupons";
import { CartCouponSection } from "@/components/cart/cart-coupon-section";
import { CartItemRow } from "@/components/cart/cart-item-row";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export interface CartPageClientProps {
  country: MarketCountry;
}

function CartPageSkeleton() {
  return (
    <Container className="py-8 sm:py-12">
      <div
        aria-busy="true"
        aria-label="Loading shopping cart"
        className="space-y-6"
      >
        <div className="space-y-2">
          <Skeleton className="h-10 w-52" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-36 w-full rounded-xl" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </Container>
  );
}

export function CartPageClient({ country }: CartPageClientProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const {
    lastRemoved,
    updateQuantity,
    removeItem,
    undoRemove,
    dismissUndo,
    clearCart,
  } = useCartActions(country);

  const {
    isHydrated,
    entries,
    resolvedItems,
    summary,
    isLoadingInitial,
    hasNetworkError,
    refetchAll,
  } = useCartLiveItems(country, { enabled: true });

  const hasCartContent = isHydrated && entries.length > 0 && !isLoadingInitial;

  const publicCouponsQuery = usePublicCoupons(country, {
    enabled: hasCartContent,
  });

  const cartCoupon = useCartCoupon(country, resolvedItems, {
    enabled: hasCartContent,
  });

  const displaySubtotal = cartCoupon.validatedSubtotal ?? summary.subtotal;
  const estimatedTotal = cartCoupon.payableSubtotal ?? summary.subtotal;

  if (!isHydrated || (entries.length > 0 && isLoadingInitial)) {
    return <CartPageSkeleton />;
  }

  if (entries.length === 0) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="mx-auto max-w-xl">
          {lastRemoved ? (
            <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm">
              <span className="text-foreground">Item removed from cart.</span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={undoRemove}
                  className="gap-1.5"
                >
                  <RotateCcw aria-hidden="true" className="size-3.5" />
                  <span>Undo</span>
                </Button>
                <button
                  type="button"
                  onClick={dismissUndo}
                  aria-label="Dismiss undo notification"
                  className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>
          ) : null}

          <EmptyState
            icon={<ShoppingBag aria-hidden="true" className="size-6" />}
            title="Your cart is empty"
            description="Browse Japaika's curated collection of gemstones, Rudraksha, bracelets, and sacred essentials to add items to your cart."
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
                  href={localizePath("/", country)}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "min-h-11"
                  )}
                >
                  Return Home
                </Link>
              </div>
            }
          />
        </div>
      </Container>
    );
  }

  const adjustedCount = resolvedItems.filter(
    (item) => typeof item.adjustedFromQuantity === "number"
  ).length;

  return (
    <>
      <Container className="py-8 pb-28 sm:py-12 md:pb-16">
        <div className="space-y-6">
          {/* Page Header */}
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-5">
            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Shopping Cart
              </h1>
              <p className="text-sm text-muted-foreground">
                {summary.itemCount} {summary.itemCount === 1 ? "item" : "items"}{" "}
                saved in this browser for {country === "IN" ? "India (INR)" : "United States (USD)"}.
              </p>
            </div>

            {!confirmClear ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmClear(true)}
                className="min-h-10 gap-1.5 text-muted-foreground hover:border-destructive/40 hover:bg-destructive-soft hover:text-destructive"
              >
                <Trash2 aria-hidden="true" className="size-3.5" />
                <span>Clear Cart</span>
              </Button>
            ) : (
              <div
                role="region"
                aria-label="Confirm clear cart"
                className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive-soft/70 px-3 py-1.5"
              >
                <span className="text-xs font-medium text-foreground">
                  Remove all items?
                </span>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    clearCart();
                    setConfirmClear(false);
                  }}
                >
                  Confirm
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>

          {/* Alerts & Undo */}
          {hasNetworkError ? (
            <StatusBanner
              variant="warning"
              title="Unable to verify live pricing and availability"
            >
              <p>
                We could not reach the catalog service to refresh live stock and
                prices. Your cart references remain saved locally.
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
              title="Some items require your attention"
            >
              {summary.unavailableCount}{" "}
              {summary.unavailableCount === 1 ? "item is" : "items are"}{" "}
              currently out of stock or unavailable in this region and{" "}
              {summary.unavailableCount === 1 ? "has" : "have"} been excluded
              from the subtotal.
            </StatusBanner>
          ) : null}

          {adjustedCount > 0 ? (
            <StatusBanner variant="info" title="Quantities updated to live stock">
              {adjustedCount === 1
                ? "One item's quantity was adjusted to match current stock availability."
                : `${adjustedCount} items had their quantities adjusted to match current stock availability.`}
            </StatusBanner>
          ) : null}

          {lastRemoved ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm">
              <span className="text-foreground">Item removed from cart.</span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={undoRemove}
                  className="gap-1.5"
                >
                  <RotateCcw aria-hidden="true" className="size-3.5" />
                  <span>Undo</span>
                </Button>
                <button
                  type="button"
                  onClick={dismissUndo}
                  aria-label="Dismiss undo notification"
                  className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>
          ) : null}

          {/* Two-Column Content */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Cart Items Column */}
            <div className="space-y-4 lg:col-span-8">
              {resolvedItems.map((item) => (
                <CartItemRow
                  key={item.variantId}
                  item={item}
                  variant="page"
                  onUpdateQuantity={updateQuantity}
                  onRemove={removeItem}
                />
              ))}

              <div className="pt-2">
                <Link
                  href={localizePath("/products", country)}
                  className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary underline-offset-4 transition-colors hover:text-accent hover:underline"
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  <span>Continue Shopping</span>
                </Link>
              </div>
            </div>

            {/* Sticky Order Summary */}
            <aside
              aria-labelledby="order-summary-heading"
              className="rounded-2xl border border-border bg-card p-6 lg:sticky lg:top-[calc(var(--site-header-height)+1.25rem)] lg:col-span-4"
            >
              <h2
                id="order-summary-heading"
                className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
              >
                Order Summary
              </h2>

              <div className="mt-5">
                <CartCouponSection
                  country={country}
                  currency={summary.currency}
                  currentSubtotal={displaySubtotal}
                  hasPurchasableItems={cartCoupon.hasPurchasableItems}
                  variant="page"
                  appliedCouponCode={cartCoupon.appliedCouponCode}
                  appliedCoupon={cartCoupon.appliedCoupon}
                  discountAmount={cartCoupon.discountAmount}
                  isApplying={cartCoupon.isApplying}
                  applyingCode={cartCoupon.applyingCode}
                  isRevalidating={cartCoupon.isRevalidating}
                  applyError={cartCoupon.applyError}
                  networkValidationError={cartCoupon.networkValidationError}
                  couponNotice={cartCoupon.couponNotice}
                  publicCoupons={publicCouponsQuery.data?.items ?? []}
                  isLoadingPublicCoupons={publicCouponsQuery.isPending}
                  hasPublicCouponsError={publicCouponsQuery.isError}
                  onApplyCoupon={cartCoupon.applyCoupon}
                  onRemoveCoupon={cartCoupon.removeCoupon}
                  onClearApplyError={cartCoupon.clearApplyError}
                  onDismissNotice={cartCoupon.dismissNotice}
                  onRetryValidation={cartCoupon.retryValidation}
                  onRetryPublicCoupons={() => void publicCouponsQuery.refetch()}
                />
              </div>

              <Separator className="my-5" />

              <dl className="space-y-3 text-sm">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground">
                    Subtotal ({summary.purchasableItemCount}{" "}
                    {summary.purchasableItemCount === 1 ? "item" : "items"})
                  </dt>
                  <dd className="font-medium text-foreground tabular-nums">
                    {formatPrice(displaySubtotal, summary.currency)}
                  </dd>
                </div>

                {summary.totalSavings > 0 ? (
                  <div className="flex items-baseline justify-between gap-4 text-success">
                    <dt>Product Savings</dt>
                    <dd className="font-medium tabular-nums">
                      -{formatPrice(summary.totalSavings, summary.currency)}
                    </dd>
                  </div>
                ) : null}

                {cartCoupon.appliedCoupon && cartCoupon.discountAmount > 0 ? (
                  <div className="flex items-baseline justify-between gap-4 text-success">
                    <dt>Coupon ({cartCoupon.appliedCoupon.code})</dt>
                    <dd className="font-medium tabular-nums">
                      -{formatPrice(cartCoupon.discountAmount, summary.currency)}
                    </dd>
                  </div>
                ) : null}

                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground">Shipping</dt>
                  <dd className="text-xs font-medium text-muted-foreground">
                    Calculated at checkout
                  </dd>
                </div>

                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground">Tax</dt>
                  <dd className="text-xs font-medium text-muted-foreground">
                    {formatCartTaxSummary(resolvedItems)}
                  </dd>
                </div>
              </dl>

              <Separator className="my-5" />

              <div className="flex items-baseline justify-between gap-4 tabular-nums">
                <span className="text-base font-semibold text-foreground">
                  Estimated Total
                </span>
                <span className="text-2xl font-semibold text-foreground">
                  {formatPrice(estimatedTotal, summary.currency)}
                </span>
              </div>

              <div className="mt-6 space-y-3">
                {summary.purchasableItemCount > 0 ? (
                  <Link
                    href={localizePath("/checkout", country)}
                    className={cn(
                      buttonVariants({ variant: "default", size: "lg" }),
                      "h-12 w-full gap-2 text-sm font-semibold"
                    )}
                  >
                    <Lock aria-hidden="true" className="size-4" />
                    <span>Proceed to Checkout</span>
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                ) : (
                  <Button
                    type="button"
                    size="lg"
                    disabled
                    aria-disabled="true"
                    className="h-12 w-full gap-2 text-sm font-semibold"
                  >
                    <Lock aria-hidden="true" className="size-4" />
                    <span>Proceed to Checkout</span>
                  </Button>
                )}

                <p className="text-xs leading-relaxed text-muted-foreground">
                  Secure checkout powered by Razorpay. Your cart remains saved
                  in this browser until your order is placed.
                </p>

                <Link
                  href={localizePath("/products", country)}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "h-11 w-full text-sm"
                  )}
                >
                  Continue Shopping
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </Container>

      {/* Mobile Sticky Summary Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(26,35,50,0.16)] backdrop-blur-md md:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground">
              Estimated Total ({summary.purchasableItemCount}{" "}
              {summary.purchasableItemCount === 1 ? "item" : "items"})
            </p>
            <p className="truncate text-lg font-semibold text-foreground tabular-nums">
              {formatPrice(estimatedTotal, summary.currency)}
              {cartCoupon.discountAmount > 0 ? (
                <span className="ml-2 text-xs font-medium text-success">
                  (-{formatPrice(cartCoupon.discountAmount, summary.currency)})
                </span>
              ) : null}
            </p>
          </div>
          {summary.purchasableItemCount > 0 ? (
            <Link
              href={localizePath("/checkout", country)}
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "min-h-11 shrink-0 gap-1.5 px-4 text-xs font-semibold"
              )}
            >
              <Lock aria-hidden="true" className="size-3.5" />
              <span>Checkout</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          ) : (
            <Button
              type="button"
              size="lg"
              disabled
              aria-disabled="true"
              className="min-h-11 shrink-0 gap-1.5 px-4 text-xs font-semibold"
            >
              <Lock aria-hidden="true" className="size-3.5" />
              <span>Checkout</span>
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
