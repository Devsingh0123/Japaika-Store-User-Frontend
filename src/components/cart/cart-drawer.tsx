"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Lock, RotateCcw, ShoppingBag, X } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { localizePath, type MarketCountry } from "@/lib/market";
import { cn } from "@/lib/utils";
import { useCartActions, useCartLiveItems } from "@/hooks/use-cart";
import { useCartCoupon, usePublicCoupons } from "@/hooks/use-coupons";
import { useAppSelector } from "@/store/hooks";
import { CartCouponSection } from "@/components/cart/cart-coupon-section";
import { CartItemRow } from "@/components/cart/cart-item-row";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export interface CartDrawerProps {
  country: MarketCountry;
}

export function CartDrawer({ country }: CartDrawerProps) {
  const isOpen = useAppSelector((state) => state.cart.isDrawerOpen);
  const {
    lastRemoved,
    announcement,
    updateQuantity,
    removeItem,
    undoRemove,
    dismissUndo,
    closeDrawer,
  } = useCartActions(country);

  const {
    entries,
    resolvedItems,
    summary,
    isLoadingInitial,
    hasNetworkError,
    refetchAll,
  } = useCartLiveItems(country, { enabled: isOpen });

  const canEvaluateCoupons = isOpen && entries.length > 0 && !isLoadingInitial;

  const publicCouponsQuery = usePublicCoupons(country, {
    enabled: canEvaluateCoupons,
  });

  const cartCoupon = useCartCoupon(country, resolvedItems, {
    enabled: canEvaluateCoupons,
  });

  const displaySubtotal = cartCoupon.validatedSubtotal ?? summary.subtotal;
  const estimatedTotal = cartCoupon.payableSubtotal ?? summary.subtotal;

  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeDrawer();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeDrawer]);

  const totalCount = entries.reduce((sum, entry) => sum + entry.quantity, 0);

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <AnimatePresence>
        {isOpen ? (
          <div className="fixed inset-0 z-50">
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={closeDrawer}
              className="fixed inset-0 bg-primary/40 backdrop-blur-[1px]"
            />

            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Shopping cart"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-y-0 right-0 flex w-[92vw] max-w-md flex-col bg-background shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <ShoppingBag
                    aria-hidden="true"
                    className="size-5 text-accent"
                  />
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Shopping Cart
                  </h2>
                  {totalCount > 0 ? (
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold text-foreground tabular-nums">
                      {totalCount}
                    </span>
                  ) : null}
                </div>

                <Button
                  ref={closeButtonRef}
                  type="button"
                  variant="ghost"
                  size="icon-touch"
                  onClick={closeDrawer}
                  aria-label="Close shopping cart"
                >
                  <X aria-hidden="true" className="size-5" />
                </Button>
              </div>

              {/* Undo Removal Strip */}
              {lastRemoved ? (
                <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-subtle px-5 py-2.5 text-xs">
                  <span className="text-foreground">Item removed from cart.</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={undoRemove}
                      className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 font-semibold text-accent transition-colors hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                    >
                      <RotateCcw aria-hidden="true" className="size-3.5" />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      onClick={dismissUndo}
                      aria-label="Dismiss undo notification"
                      className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                    >
                      <X aria-hidden="true" className="size-3.5" />
                    </button>
                  </div>
                </div>
              ) : null}

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto px-5 py-4">
                {hasNetworkError ? (
                  <div className="mb-4">
                    <StatusBanner
                      variant="warning"
                      title="Unable to verify live availability"
                    >
                      <p>
                        We could not refresh live pricing and stock right now.
                        Your saved cart items remain intact.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void refetchAll()}
                        className="mt-2.5"
                      >
                        Retry
                      </Button>
                    </StatusBanner>
                  </div>
                ) : null}

                {!isLoadingInitial && summary.unavailableCount > 0 ? (
                  <div className="mb-4">
                    <StatusBanner
                      variant="warning"
                      title="Some items require attention"
                    >
                      {summary.unavailableCount}{" "}
                      {summary.unavailableCount === 1 ? "item is" : "items are"}{" "}
                      out of stock or unavailable in this region and{" "}
                      {summary.unavailableCount === 1 ? "is" : "are"} excluded
                      from the total.
                    </StatusBanner>
                  </div>
                ) : null}

                {entries.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                    <div className="flex size-14 items-center justify-center rounded-full bg-surface-subtle text-accent">
                      <ShoppingBag aria-hidden="true" className="size-6" />
                    </div>
                    <h3 className="mt-4 text-xl font-semibold tracking-tight text-foreground">
                      Your cart is empty
                    </h3>
                    <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                      Explore curated gemstones, Rudraksha, bracelets, and
                      sacred essentials to begin your selection.
                    </p>
                    <Link
                      href={localizePath("/products", country)}
                      onClick={closeDrawer}
                      className={cn(
                        buttonVariants({ variant: "default", size: "lg" }),
                        "mt-6 min-h-11 gap-2"
                      )}
                    >
                      <span>Explore Collection</span>
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                ) : isLoadingInitial ? (
                  <div
                    aria-busy="true"
                    aria-label="Loading live cart details"
                    className="space-y-4"
                  >
                    {entries.map((entry) => (
                      <div
                        key={entry.variantId}
                        className="flex gap-3.5 border-b border-border/80 pb-4"
                      >
                        <Skeleton className="size-20 shrink-0 rounded-lg" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-3 w-1/2" />
                          <Skeleton className="h-9 w-28" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div>
                    {resolvedItems.map((item) => (
                      <CartItemRow
                        key={item.variantId}
                        item={item}
                        variant="drawer"
                        onUpdateQuantity={updateQuantity}
                        onRemove={removeItem}
                        onNavigate={closeDrawer}
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Sticky Drawer Footer */}
              {entries.length > 0 ? (
                <div className="border-t border-border bg-card px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  {!isLoadingInitial ? (
                    <div className="mb-3">
                      <CartCouponSection
                        country={country}
                        currency={summary.currency}
                        currentSubtotal={displaySubtotal}
                        hasPurchasableItems={cartCoupon.hasPurchasableItems}
                        variant="drawer"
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
                        onRetryPublicCoupons={() =>
                          void publicCouponsQuery.refetch()
                        }
                      />
                    </div>
                  ) : null}

                  <div className="space-y-1.5 text-sm">
                    <div className="flex items-baseline justify-between">
                      <span className="text-muted-foreground">
                        {cartCoupon.discountAmount > 0
                          ? `Estimated Total (${summary.purchasableItemCount} ${summary.purchasableItemCount === 1 ? "item" : "items"})`
                          : `Subtotal (${summary.purchasableItemCount} ${summary.purchasableItemCount === 1 ? "item" : "items"})`}
                      </span>
                      <span className="text-lg font-semibold text-foreground tabular-nums">
                        {formatPrice(estimatedTotal, summary.currency)}
                      </span>
                    </div>

                    {cartCoupon.appliedCoupon && cartCoupon.discountAmount > 0 ? (
                      <div className="flex items-baseline justify-between text-xs text-success">
                        <span>Coupon ({cartCoupon.appliedCoupon.code})</span>
                        <span className="font-medium tabular-nums">
                          -{formatPrice(cartCoupon.discountAmount, summary.currency)}
                        </span>
                      </div>
                    ) : null}

                    {summary.totalSavings > 0 ? (
                      <div className="flex items-baseline justify-between text-xs text-success">
                        <span>Product Savings</span>
                        <span className="font-medium tabular-nums">
                          -{formatPrice(summary.totalSavings, summary.currency)}
                        </span>
                      </div>
                    ) : null}

                    <p className="text-xs text-muted-foreground">
                      {country === "IN"
                        ? "Inclusive of GST · Shipping calculated at checkout."
                        : "Priced in USD · Shipping calculated at checkout."}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-col gap-2">
                    {summary.purchasableItemCount > 0 && !isLoadingInitial ? (
                      <Link
                        href={localizePath("/checkout", country)}
                        onClick={closeDrawer}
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

                    <Button
                      type="button"
                      variant="outline"
                      size="lg"
                      onClick={closeDrawer}
                      className="h-11 w-full text-sm"
                    >
                      Continue Shopping
                    </Button>
                  </div>
                </div>
              ) : null}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
