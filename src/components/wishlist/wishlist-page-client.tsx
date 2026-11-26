"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Heart,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { localizePath, type MarketCountry } from "@/lib/market";
import { cn } from "@/lib/utils";
import { useCartActions } from "@/hooks/use-cart";
import { useWishlistLiveItems } from "@/hooks/use-wishlist";
import type { ResolvedWishlistItem } from "@/types/wishlist";
import { WishlistItemCard } from "@/components/wishlist/wishlist-item-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export interface WishlistPageClientProps {
  country: MarketCountry;
}

function WishlistPageSkeleton() {
  return (
    <Container className="py-8 sm:py-12">
      <div
        aria-busy="true"
        aria-label="Loading saved wishlist"
        className="space-y-6"
      >
        <div className="space-y-2">
          <Skeleton className="h-10 w-52" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-square w-full rounded-xl" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </Container>
  );
}

export function WishlistPageClient({ country }: WishlistPageClientProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const {
    isHydrated,
    entries,
    resolvedItems,
    isLoadingInitial,
    hasNetworkError,
    lastRemoved,
    announcement,
    removeItem,
    undoRemove,
    dismissUndo,
    clearWishlist,
    refetchAll,
  } = useWishlistLiveItems(country);

  const { addItem, getItemQuantity, openDrawer } = useCartActions(country);

  const handleAddToCart = (item: ResolvedWishlistItem) => {
    if (!item.product || !item.resolvedVariant) {
      return;
    }
    const existingQty = getItemQuantity(item.resolvedVariant.id);
    if (existingQty >= item.resolvedVariant.stockQuantity) {
      openDrawer();
      return;
    }
    addItem(item.product, item.resolvedVariant, 1, { openDrawer: true });
  };

  if (!isHydrated || (entries.length > 0 && isLoadingInitial)) {
    return <WishlistPageSkeleton />;
  }

  if (entries.length === 0) {
    return (
      <Container className="py-12 sm:py-16">
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </div>
        <div className="mx-auto max-w-xl">
          {lastRemoved ? (
            <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-sm">
              <span className="text-foreground">
                Item removed from wishlist.
              </span>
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
            icon={<Heart aria-hidden="true" className="size-6" />}
            title="Your wishlist is empty"
            description="Tap the heart icon on any gemstone, Rudraksha, bracelet, or sacred piece to save it here for easy review later."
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

  return (
    <Container className="py-8 sm:py-12 lg:py-14">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-5">
          <div className="space-y-1">
            <h1 className="font-heading text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              Saved Wishlist
            </h1>
            <p className="text-sm text-muted-foreground">
              {entries.length} {entries.length === 1 ? "piece" : "pieces"} saved
              in this browser for{" "}
              {country === "IN" ? "India (INR)" : "United States (USD)"}.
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
              <span>Clear Wishlist</span>
            </Button>
          ) : (
            <div
              role="region"
              aria-label="Confirm clear wishlist"
              className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive-soft/70 px-3 py-1.5"
            >
              <span className="text-xs font-medium text-foreground">
                Remove all saved items?
              </span>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => {
                  clearWishlist();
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

        {/* Network Error / Undo Banners */}
        {hasNetworkError ? (
          <StatusBanner
            variant="warning"
            title="Unable to verify live pricing and availability"
          >
            <p>
              We could not reach the catalog service right now. Your saved
              wishlist remains intact in this browser.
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
        ) : null}

        {lastRemoved ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3 text-sm">
            <span className="text-foreground">Item removed from wishlist.</span>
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

        {/* Responsive Wishlist Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {resolvedItems.map((item) => (
            <WishlistItemCard
              key={item.productId}
              item={item}
              inCartQty={
                item.resolvedVariant
                  ? getItemQuantity(item.resolvedVariant.id)
                  : 0
              }
              onAddToCart={handleAddToCart}
              onRemove={removeItem}
            />
          ))}
        </div>
      </div>
    </Container>
  );
}
