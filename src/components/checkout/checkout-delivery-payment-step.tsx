"use client";

import { Lock, ShieldCheck, Truck } from "lucide-react";
import {
  formatDeliveryEstimate,
  type EstimatedShippingSummary,
} from "@/lib/checkout-helpers";
import { formatPrice } from "@/lib/format";
import type { MarketCountry, MarketCurrency } from "@/lib/market";
import type { ShippingConfig } from "@/types/order";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export interface CheckoutDeliveryPaymentStepProps {
  country: MarketCountry;
  currency: MarketCurrency;
  shippingConfig: ShippingConfig | null;
  shippingSummary: EstimatedShippingSummary;
  isLoadingShipping: boolean;
  isShippingError: boolean;
  shippingErrorMessage: string | null;
  customerNotes: string;
  disabled?: boolean;
  onNotesChange: (value: string) => void;
  onRetryShipping: () => void;
}

const MAX_NOTES_LENGTH = 500;

export function CheckoutDeliveryPaymentStep({
  country,
  currency,
  shippingConfig,
  shippingSummary,
  isLoadingShipping,
  isShippingError,
  shippingErrorMessage,
  customerNotes,
  disabled = false,
  onNotesChange,
  onRetryShipping,
}: CheckoutDeliveryPaymentStepProps) {
  const deliveryEstimate = shippingConfig
    ? formatDeliveryEstimate(
        shippingConfig.estimatedDaysMin,
        shippingConfig.estimatedDaysMax
      )
    : null;

  return (
    <div className="space-y-6">
      {/* Delivery Method Section */}
      <section
        aria-labelledby="checkout-delivery-heading"
        className="rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Truck aria-hidden="true" className="size-4" />
          </div>
          <div>
            <h2
              id="checkout-delivery-heading"
              className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
            >
              Delivery & Notes
            </h2>
            <p className="text-xs text-muted-foreground">
              Shipping rate is determined live for{" "}
              {country === "IN" ? "India (INR)" : "United States (USD)"}.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {isLoadingShipping ? (
            <Skeleton className="h-20 w-full rounded-xl" />
          ) : isShippingError || !shippingConfig?.isActive ? (
            <StatusBanner
              variant="warning"
              title="Shipping unavailable for this region"
            >
              <p>
                {shippingErrorMessage ||
                  "We could not load shipping rates for this region right now."}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRetryShipping}
                className="mt-2.5"
              >
                Retry
              </Button>
            </StatusBanner>
          ) : (
            <div className="rounded-xl border border-accent/35 bg-accent-soft/35 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">
                      {country === "IN"
                        ? "Standard Insured Domestic Delivery"
                        : "Standard International Delivery"}
                    </span>
                    {shippingSummary.isFreeShipping ? (
                      <Badge variant="success" className="text-[11px]">
                        Free Shipping
                      </Badge>
                    ) : null}
                  </div>
                  {deliveryEstimate ? (
                    <p className="text-xs text-muted-foreground">
                      {deliveryEstimate}
                    </p>
                  ) : null}
                  {!shippingSummary.isFreeShipping &&
                  shippingSummary.freeShippingShortfall > 0 &&
                  shippingSummary.freeShippingThreshold ? (
                    <p className="text-xs font-medium text-accent tabular-nums">
                      Add{" "}
                      {formatPrice(
                        shippingSummary.freeShippingShortfall,
                        currency
                      )}{" "}
                      more for free shipping (orders{" "}
                      {formatPrice(
                        shippingSummary.freeShippingThreshold,
                        currency
                      )}
                      +).
                    </p>
                  ) : null}
                </div>

                <span className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                  {shippingSummary.isFreeShipping
                    ? "Free"
                    : formatPrice(shippingSummary.shippingAmount, currency)}
                </span>
              </div>
            </div>
          )}

          {/* Optional Customer Notes */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="checkout-customer-notes"
                className="text-xs font-medium text-foreground"
              >
                Delivery Instructions{" "}
                <span className="font-normal text-muted-foreground">
                  (Optional)
                </span>
              </label>
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {customerNotes.length}/{MAX_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              id="checkout-customer-notes"
              rows={2}
              maxLength={MAX_NOTES_LENGTH}
              disabled={disabled}
              value={customerNotes}
              onChange={(event) => onNotesChange(event.target.value)}
              placeholder="Gate code, preferred delivery window, or special handling instructions…"
              className="w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        </div>
      </section>

      {/* Payment Method Section */}
      <section
        aria-labelledby="checkout-payment-heading"
        className="rounded-2xl border border-border bg-card p-5 sm:p-6"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent">
            <Lock aria-hidden="true" className="size-4" />
          </div>
          <div>
            <h2
              id="checkout-payment-heading"
              className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
            >
              Payment Method
            </h2>
            <p className="text-xs text-muted-foreground">
              Encrypted checkout processed securely via Razorpay.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-accent/35 bg-surface-subtle/60 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">
                  Razorpay Secure Checkout
                </span>
                <Badge variant="outline" className="text-[11px]">
                  {currency}
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {country === "IN"
                  ? "Pay seamlessly using UPI, Credit/Debit Cards, NetBanking, or popular Indian wallets."
                  : "Pay securely in USD using international Credit or Debit Cards."}
              </p>
            </div>
            <ShieldCheck
              aria-hidden="true"
              className="size-5 shrink-0 text-success"
            />
          </div>

          <p className="mt-3 border-t border-border/70 pt-2.5 text-[11px] text-muted-foreground">
            Japaika never sees or stores your card or UPI credentials. Stock is
            reserved as soon as you proceed to payment.
          </p>
        </div>
      </section>
    </div>
  );
}
