"use client";

import { useMemo, useState } from "react";
import { MapPin, Plus } from "lucide-react";
import type { MarketCountry } from "@/lib/market";
import {
  MAX_ADDRESSES_PER_USER,
  parseFormApiError,
} from "@/lib/profile-helpers";
import { cn } from "@/lib/utils";
import {
  useAddressesQuery,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
} from "@/hooks/use-profile";
import type { CustomerUser } from "@/types/auth";
import type { CustomerAddress } from "@/types/profile";
import { AddressCard } from "@/components/account/address-card";
import { AddressFormDrawer } from "@/components/account/address-form-drawer";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export interface AddressBookSectionProps {
  country: MarketCountry;
  user: CustomerUser;
}

type CountryFilter = "ALL" | MarketCountry;

export function AddressBookSection({
  country,
  user,
}: AddressBookSectionProps) {
  const [filter, setFilter] = useState<CountryFilter>("ALL");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const addressesQuery = useAddressesQuery({ enabled: true });
  const setDefaultMutation = useSetDefaultAddressMutation();
  const deleteMutation = useDeleteAddressMutation();

  const allAddresses = useMemo(
    () => addressesQuery.data ?? [],
    [addressesQuery.data]
  );

  const hasInAddresses = useMemo(
    () => allAddresses.some((addr) => addr.country === "IN"),
    [allAddresses]
  );
  const hasUsAddresses = useMemo(
    () => allAddresses.some((addr) => addr.country === "US"),
    [allAddresses]
  );
  const showCountryFilters = hasInAddresses && hasUsAddresses;

  const filteredAddresses = useMemo(() => {
    if (filter === "ALL" || !showCountryFilters) {
      return allAddresses;
    }
    return allAddresses.filter((addr) => addr.country === filter);
  }, [allAddresses, filter, showCountryFilters]);

  const atAddressLimit = allAddresses.length >= MAX_ADDRESSES_PER_USER;

  const handleOpenCreate = () => {
    setFeedback(null);
    setEditingAddress(null);
    setDrawerOpen(true);
  };

  const handleOpenEdit = (address: CustomerAddress) => {
    setFeedback(null);
    setEditingAddress(address);
    setDrawerOpen(true);
  };

  const handleSetDefault = async (id: string) => {
    setFeedback(null);
    setSettingDefaultId(id);
    try {
      await setDefaultMutation.mutateAsync(id);
      setFeedback({
        variant: "success",
        message: "Default shipping address updated.",
      });
    } catch (error) {
      const parsed = parseFormApiError(error);
      setFeedback({
        variant: "error",
        message:
          parsed.formError || "Unable to update default address right now.",
      });
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    setDeletingId(id);
    try {
      const result = await deleteMutation.mutateAsync(id);
      setFeedback({
        variant: "success",
        message: result.newDefaultAddressId
          ? "Address removed and your default shipping address was updated."
          : "Address removed from your address book.",
      });
    } catch (error) {
      const parsed = parseFormApiError(error);
      setFeedback({
        variant: "error",
        message: parsed.formError || "Unable to delete this address right now.",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <section aria-labelledby="address-book-heading" className="space-y-6">
        {/* Top Toolbar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2
              id="address-book-heading"
              className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
            >
              Saved Addresses
            </h2>
            <p className="text-sm text-muted-foreground tabular-nums">
              {allAddresses.length} of {MAX_ADDRESSES_PER_USER} saved addresses
              {atAddressLimit ? " (maximum reached)" : ""}.
            </p>
          </div>

          <Button
            type="button"
            size="lg"
            disabled={atAddressLimit}
            onClick={handleOpenCreate}
            className="min-h-11 self-start gap-2 sm:self-auto"
          >
            <Plus aria-hidden="true" className="size-4" />
            <span>Add New Address</span>
          </Button>
        </div>

        {/* Country Filter Pills (shown only when saved addresses span both countries) */}
        {showCountryFilters ? (
          <div
            role="group"
            aria-label="Filter saved addresses by country"
            className="flex flex-wrap items-center gap-2"
          >
            {(
              [
                { key: "ALL", label: `All (${allAddresses.length})` },
                {
                  key: "US",
                  label: `United States (${allAddresses.filter((a) => a.country === "US").length})`,
                },
                {
                  key: "IN",
                  label: `India (${allAddresses.filter((a) => a.country === "IN").length})`,
                },
              ] as const
            ).map((option) => {
              const active = filter === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(option.key)}
                  className={cn(
                    "inline-flex min-h-10 items-center rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    active
                      ? "border-accent bg-accent-soft text-accent-soft-foreground"
                      : "border-border bg-card text-foreground hover:border-foreground/25 hover:bg-secondary/60"
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Status Feedback */}
        <div aria-live="polite" aria-atomic="true">
          {feedback ? (
            <StatusBanner variant={feedback.variant}>
              {feedback.message}
            </StatusBanner>
          ) : null}
        </div>

        {addressesQuery.isError ? (
          <StatusBanner
            variant="warning"
            title="Unable to load saved addresses"
          >
            <p>
              We could not retrieve your address book right now. Please try
              again.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void addressesQuery.refetch()}
              className="mt-2.5"
            >
              Retry
            </Button>
          </StatusBanner>
        ) : addressesQuery.isPending ? (
          <div
            aria-busy="true"
            aria-label="Loading saved addresses"
            className="grid grid-cols-1 gap-5 md:grid-cols-2"
          >
            <Skeleton className="h-52 rounded-2xl" />
            <Skeleton className="h-52 rounded-2xl" />
          </div>
        ) : allAddresses.length === 0 ? (
          <EmptyState
            icon={<MapPin aria-hidden="true" className="size-6" />}
            title="No saved addresses yet"
            description="Save your India (PIN) or US (ZIP) shipping addresses with instant postal auto-fill for faster future orders."
            action={
              <Button
                type="button"
                size="lg"
                onClick={handleOpenCreate}
                className="min-h-11 gap-2"
              >
                <Plus aria-hidden="true" className="size-4" />
                <span>Add Your First Address</span>
              </Button>
            }
          />
        ) : filteredAddresses.length === 0 ? (
          <EmptyState
            icon={<MapPin aria-hidden="true" className="size-6" />}
            title={`No ${filter === "IN" ? "India" : "United States"} addresses saved`}
            description="Switch back to All addresses or add a new address for this region."
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilter("ALL")}
                  className="min-h-11"
                >
                  Show All Addresses
                </Button>
                {!atAddressLimit ? (
                  <Button
                    type="button"
                    onClick={handleOpenCreate}
                    className="min-h-11 gap-1.5"
                  >
                    <Plus aria-hidden="true" className="size-4" />
                    <span>Add Address</span>
                  </Button>
                ) : null}
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {filteredAddresses.map((address) => (
              <AddressCard
                key={address.id}
                address={address}
                isSettingDefault={settingDefaultId === address.id}
                isDeleting={deletingId === address.id}
                onEdit={handleOpenEdit}
                onSetDefault={(id) => void handleSetDefault(id)}
                onDelete={(id) => void handleDelete(id)}
              />
            ))}
          </div>
        )}
      </section>

      <AddressFormDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        editingAddress={editingAddress}
        defaultCountry={filter === "ALL" ? country : filter}
        defaultFullName={user.fullName}
        defaultPhone={user.phone}
        isFirstAddress={allAddresses.length === 0 && !editingAddress}
        onSaved={(message) => setFeedback({ variant: "success", message })}
      />
    </>
  );
}
