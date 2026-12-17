"use client";

import { useState } from "react";
import { Plus, Truck } from "lucide-react";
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

export interface CheckoutDeliverySectionProps {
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

export function CheckoutDeliverySection({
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
}: CheckoutDeliverySectionProps) {
  const [notesOpen, setNotesOpen] = useState(false);
  const isNotesExpanded = notesOpen || customerNotes.length > 0;

  const deliveryEstimate = shippingConfig
    ? formatDeliveryEstimate(
        shippingConfig.estimatedDaysMin,
        shippingConfig.estimatedDaysMax
      )
    : null;

  return (
    <section
      aria-labelledby="checkout-delivery-heading"
      className="rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          id="checkout-delivery-heading"
          className="text-base font-semibold tracking-tight text-foreground sm:text-lg"
        >
          Delivery
        </h2>
      </div>

      <div className="mt-3.5 space-y-3.5">
        {isLoadingShipping ? (
          <Skeleton className="h-16 w-full rounded-xl" />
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
          <div className="flex items-start justify-between gap-3 rounded-xl border border-border/80 bg-surface-subtle/45 px-4 py-3.5">
            <div className="flex items-start gap-2.5">
              <Truck
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-accent"
              />
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {country === "IN"
                      ? "Standard Insured Delivery"
                      : "Standard International Delivery"}
                  </span>
                  {shippingSummary.isFreeShipping ? (
                    <Badge variant="success" className="text-[11px]">
                      Free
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
                  <p className="pt-0.5 text-xs font-medium text-accent tabular-nums">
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
            </div>

            <span className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
              {shippingSummary.isFreeShipping
                ? "Free"
                : formatPrice(shippingSummary.shippingAmount, currency)}
            </span>
          </div>
        )}

        {/* Collapsible Optional Delivery Note */}
        {!isNotesExpanded ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setNotesOpen(true)}
            className="inline-flex min-h-9 items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus aria-hidden="true" className="size-3.5" />
            <span>Add delivery note (optional)</span>
          </button>
        ) : (
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="checkout-customer-notes"
                className="text-xs font-medium text-foreground"
              >
                Delivery Note{" "}
                <span className="font-normal text-muted-foreground">
                  (Optional)
                </span>
              </label>
              <div className="flex items-center gap-3">
                {customerNotes.length > 0 ? (
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {customerNotes.length}/{MAX_NOTES_LENGTH}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setNotesOpen(false)}
                    className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    Hide
                  </button>
                )}
              </div>
            </div>
            <textarea
              id="checkout-customer-notes"
              rows={2}
              maxLength={MAX_NOTES_LENGTH}
              disabled={disabled}
              value={customerNotes}
              onChange={(event) => onNotesChange(event.target.value)}
              placeholder="Gate code, preferred delivery window, or handling instructions…"
              className="w-full rounded-lg border border-input bg-background px-3.5 py-2 text-sm text-foreground transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        )}
      </div>
    </section>
  );
}
