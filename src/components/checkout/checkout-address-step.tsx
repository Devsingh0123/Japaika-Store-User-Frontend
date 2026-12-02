"use client";

import { Check, MapPin, Pencil, Phone, Plus } from "lucide-react";
import type { MarketCountry } from "@/lib/market";
import {
  formatAddressRegionLine,
  getAddressLabelDisplay,
} from "@/lib/profile-helpers";
import { cn } from "@/lib/utils";
import type { CustomerAddress } from "@/types/profile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export interface CheckoutAddressStepProps {
  country: MarketCountry;
  addresses: CustomerAddress[];
  selectedAddressId: string | null;
  isLoading: boolean;
  isError: boolean;
  disabled?: boolean;
  onSelectAddress: (id: string) => void;
  onAddAddress: () => void;
  onEditAddress: (address: CustomerAddress) => void;
  onRetry: () => void;
}

export function CheckoutAddressStep({
  country,
  addresses,
  selectedAddressId,
  isLoading,
  isError,
  disabled = false,
  onSelectAddress,
  onAddAddress,
  onEditAddress,
  onRetry,
}: CheckoutAddressStepProps) {
  const regionLabel = country === "IN" ? "India" : "United States";

  return (
    <section
      aria-labelledby="checkout-address-heading"
      className="rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-full bg-accent-soft text-accent">
            <MapPin aria-hidden="true" className="size-4" />
          </div>
          <div>
            <h2
              id="checkout-address-heading"
              className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
            >
              Shipping Address
            </h2>
            <p className="text-xs text-muted-foreground">
              Showing saved addresses for {regionLabel} ({country}).
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled}
          onClick={onAddAddress}
          className="min-h-10 gap-1.5 text-xs font-semibold"
        >
          <Plus aria-hidden="true" className="size-3.5" />
          <span>Add Address</span>
        </Button>
      </div>

      <div className="mt-5">
        {isLoading ? (
          <div
            aria-busy="true"
            aria-label="Loading saved addresses"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            <Skeleton className="h-36 w-full rounded-xl" />
            <Skeleton className="h-36 w-full rounded-xl" />
          </div>
        ) : isError ? (
          <StatusBanner variant="error" title="Could not load saved addresses">
            <p>
              We were unable to fetch your address book. Please retry or add a
              new address.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="mt-2.5"
            >
              Retry
            </Button>
          </StatusBanner>
        ) : addresses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface-subtle/60 p-6 text-center">
            <p className="text-sm font-medium text-foreground">
              No saved {regionLabel} shipping address yet
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Add a delivery address for {regionLabel} with automatic{" "}
              {country === "IN" ? "PIN code" : "ZIP code"} lookup to continue.
            </p>
            <Button
              type="button"
              variant="default"
              size="default"
              disabled={disabled}
              onClick={onAddAddress}
              className="mt-4 min-h-11 gap-1.5"
            >
              <Plus aria-hidden="true" className="size-4" />
              <span>Add Shipping Address</span>
            </Button>
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-labelledby="checkout-address-heading"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {addresses.map((address) => {
              const isSelected = selectedAddressId === address.id;
              return (
                <div
                  key={address.id}
                  className={cn(
                    "relative flex flex-col justify-between rounded-xl border p-4 transition-colors",
                    isSelected
                      ? "border-accent bg-accent-soft/45 ring-1 ring-accent/25"
                      : "border-border bg-background hover:border-foreground/25"
                  )}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={disabled}
                    onClick={() => onSelectAddress(address.id)}
                    className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="text-[11px]">
                          {getAddressLabelDisplay(address.label)}
                        </Badge>
                        {address.isDefault ? (
                          <Badge variant="accent" className="text-[11px]">
                            Default
                          </Badge>
                        ) : null}
                      </div>

                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                          isSelected
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-input bg-card"
                        )}
                      >
                        {isSelected ? <Check className="size-3" /> : null}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-semibold text-foreground">
                      {address.fullName}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {address.addressLine1}
                      {address.addressLine2 ? `, ${address.addressLine2}` : ""}
                      {address.landmark ? ` (${address.landmark})` : ""}
                    </p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {formatAddressRegionLine(address)}
                    </p>
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-foreground tabular-nums">
                      <Phone
                        aria-hidden="true"
                        className="size-3 text-muted-foreground"
                      />
                      <span>{address.phone}</span>
                    </p>
                  </button>

                  <div className="mt-3 flex justify-end border-t border-border/60 pt-2">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onEditAddress(address)}
                      className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                    >
                      <Pencil aria-hidden="true" className="size-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
