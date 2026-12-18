"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronDown, Loader2, Lock, ShoppingBag } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { formatCartTaxSummary, formatCartVariantLabel } from "@/lib/cart";
import type { EstimatedShippingSummary } from "@/lib/checkout-helpers";
import { formatPrice } from "@/lib/format";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import type { MarketCountry, MarketCurrency } from "@/lib/market";
import { cn } from "@/lib/utils";
import type { ResolvedCartItem } from "@/types/cart";
import type { AppliedCouponSummary, PublicCouponItem } from "@/types/coupon";
import { CartCouponSection } from "@/components/cart/cart-coupon-section";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export interface CheckoutOrderSummaryProps {
  country: MarketCountry;
  currency: MarketCurrency;
  purchasableItems: ResolvedCartItem[];
  purchasableItemCount: number;
  subtotal: number;
  productSavings: number;
  shippingSummary: EstimatedShippingSummary;
  isShippingReady: boolean;
  missingAddress?: boolean;
  canPlaceOrder: boolean;
  isSubmitting: boolean;
  submittingLabel: string;
  onPlaceOrder: () => void;
  couponProps: {
    appliedCouponCode: string | null;
    appliedCoupon: AppliedCouponSummary | null;
    discountAmount: number;
    isApplying: boolean;
    applyingCode: string | null;
    isRevalidating: boolean;
    applyError: string | null;
    networkValidationError: string | null;
    couponNotice: string | null;
    publicCoupons: PublicCouponItem[];
    isLoadingPublicCoupons: boolean;
    hasPublicCouponsError: boolean;
    onApplyCoupon: (code: string) => Promise<boolean>;
    onRemoveCoupon: () => void;
    onClearApplyError: () => void;
    onDismissNotice: () => void;
    onRetryValidation: () => void;
    onRetryPublicCoupons: () => void;
  };
}

function SummaryItemsList({
  items,
  currency,
}: {
  items: ResolvedCartItem[];
  currency: MarketCurrency;
}) {
  return (
    <ul className="divide-y divide-border/70">
      {items.map((item) => {
        const variantLabel = formatCartVariantLabel(item);
        const lineTotal = item.effectivePrice * item.quantity;
        const optimize = isNextOptimizedImageUrl(item.imageUrl);

        return (
          <li key={item.variantId} className="flex gap-3 py-3 first:pt-0">
            <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-surface-warm">
              {item.imageUrl ? (
                <Image
                  src={item.imageUrl}
                  alt={item.imageAlt}
                  fill
                  sizes="56px"
                  unoptimized={!optimize}
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                  <ShoppingBag aria-hidden="true" className="size-4" />
                </div>
              )}
              <span className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground tabular-nums">
                {item.quantity}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-xs font-medium text-foreground">
                {item.name}
              </p>
              {variantLabel ? (
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {variantLabel}
                </p>
              ) : null}
              <p className="mt-1 text-xs font-semibold text-foreground tabular-nums">
                {formatPrice(lineTotal, currency)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function CheckoutOrderSummary({
  country,
  currency,
  purchasableItems,
  purchasableItemCount,
  subtotal,
  productSavings,
  shippingSummary,
  isShippingReady,
  missingAddress = false,
  canPlaceOrder,
  isSubmitting,
  submittingLabel,
  onPlaceOrder,
  couponProps,
}: CheckoutOrderSummaryProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const summaryBody = (
    <div className="space-y-4">
      <SummaryItemsList items={purchasableItems} currency={currency} />

      <Separator />

      <CartCouponSection
        country={country}
        currency={currency}
        currentSubtotal={subtotal}
        hasPurchasableItems={purchasableItems.length > 0}
        variant="drawer"
        {...couponProps}
      />

      <Separator />

      <dl className="space-y-2.5 text-sm">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted-foreground">
            Subtotal ({purchasableItemCount}{" "}
            {purchasableItemCount === 1 ? "item" : "items"})
          </dt>
          <dd className="font-medium text-foreground tabular-nums">
            {formatPrice(subtotal, currency)}
          </dd>
        </div>

        {productSavings > 0 ? (
          <div className="flex items-baseline justify-between gap-4 text-success">
            <dt>Product Savings</dt>
            <dd className="font-medium tabular-nums">
              -{formatPrice(productSavings, currency)}
            </dd>
          </div>
        ) : null}

        {couponProps.appliedCoupon && couponProps.discountAmount > 0 ? (
          <div className="flex items-baseline justify-between gap-4 text-success">
            <dt>Coupon ({couponProps.appliedCoupon.code})</dt>
            <dd className="font-medium tabular-nums">
              -{formatPrice(couponProps.discountAmount, currency)}
            </dd>
          </div>
        ) : null}

        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted-foreground">Shipping</dt>
          <dd className="font-medium text-foreground tabular-nums">
            {!isShippingReady
              ? "—"
              : shippingSummary.isFreeShipping
                ? "Free"
                : formatPrice(shippingSummary.shippingAmount, currency)}
          </dd>
        </div>
      </dl>

      <Separator />

      <div className="space-y-1">
        <div className="flex items-baseline justify-between gap-4 tabular-nums">
          <span className="text-base font-semibold text-foreground">Total</span>
          <span className="text-2xl font-semibold text-foreground">
            {formatPrice(shippingSummary.grandTotal, currency)}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">
          {formatCartTaxSummary(purchasableItems)}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Collapsible Order Summary */}
      <div className="rounded-2xl border border-border bg-card lg:hidden">
        <button
          type="button"
          onClick={() => setMobileExpanded((prev) => !prev)}
          aria-expanded={mobileExpanded}
          className="flex min-h-14 w-full items-center justify-between gap-3 px-5 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
            <ShoppingBag aria-hidden="true" className="size-4 text-accent" />
            <span>
              {mobileExpanded ? "Hide" : "Show"} Order Summary (
              {purchasableItemCount})
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-4 text-muted-foreground transition-transform duration-200",
                mobileExpanded && "rotate-180"
              )}
            />
          </span>
          <span className="text-base font-semibold text-foreground tabular-nums">
            {formatPrice(shippingSummary.grandTotal, currency)}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {mobileExpanded ? (
            <motion.div
              key="mobile-summary-body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="overflow-hidden border-t border-border"
            >
              <div className="p-5">{summaryBody}</div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Desktop Sticky Sidebar Order Summary */}
      <aside
        aria-labelledby="checkout-summary-heading"
        className="hidden rounded-2xl border border-border bg-card p-6 lg:sticky lg:top-[calc(var(--site-header-height)+1.25rem)] lg:block"
      >
        <h2
          id="checkout-summary-heading"
          className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
        >
          Order Summary
        </h2>

        <div className="mt-5">{summaryBody}</div>

        <div className="mt-6 space-y-2.5">
          <Button
            type="button"
            size="lg"
            disabled={!canPlaceOrder || isSubmitting}
            onClick={onPlaceOrder}
            className="h-12 w-full gap-2 text-sm font-semibold"
          >
            {isSubmitting ? (
              <>
                <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                <span>{submittingLabel}</span>
              </>
            ) : (
              <>
                <Lock aria-hidden="true" className="size-4" />
                <span>
                  Pay {formatPrice(shippingSummary.grandTotal, currency)}
                </span>
              </>
            )}
          </Button>
          {missingAddress && !isSubmitting ? (
            <p className="text-center text-xs font-medium text-accent">
              Add a shipping address to continue.
            </p>
          ) : (
            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              {country === "IN"
                ? "Secured by Razorpay · UPI, Cards & NetBanking"
                : "Secured by Razorpay · International Cards"}
            </p>
          )}
        </div>
      </aside>
    </>
  );
}
