"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { isApiClientError } from "@/lib/api/axios";
import { catalogApi } from "@/lib/api/catalog.api";
import {
  addStoredCartEntry,
  computeCartSummary,
  reconcileCartWithCatalog,
} from "@/lib/cart";
import type { MarketCountry } from "@/lib/market";
import { queryKeys } from "@/lib/query/query-keys";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addCartEntry,
  applyStockClamps,
  clearMarketCart,
  closeCartDrawer,
  dismissCartUndo,
  openCartDrawer,
  removeCartEntry,
  undoRemoveCartEntry,
  updateCartEntryQuantity,
} from "@/store/slices/cart.slice";
import type { CartMutationResult, StoredCartEntry } from "@/types/cart";
import type { ProductDetail, ProductVariantItem } from "@/types/catalog";

/**
 * Lightweight Redux-only hook for Header & MobileNavDrawer cart badge counts.
 * Performs zero API requests during normal storefront browsing.
 */
export function useCartBadge(country: MarketCountry) {
  const dispatch = useAppDispatch();
  const isHydrated = useAppSelector((state) => state.cart.isHydrated);
  const isDrawerOpen = useAppSelector((state) => state.cart.isDrawerOpen);
  const itemCount = useAppSelector((state) =>
    state.cart.carts[country].reduce((sum, entry) => sum + entry.quantity, 0)
  );

  const openDrawer = useCallback(() => {
    dispatch(openCartDrawer());
  }, [dispatch]);

  return {
    itemCount,
    isHydrated,
    isDrawerOpen,
    openDrawer,
  };
}

/**
 * Focused cart mutation actions backed by Redux `cartSlice` + TanStack Query cache seeding.
 */
export function useCartActions(country: MarketCountry) {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const entries = useAppSelector((state) => state.cart.carts[country]);
  const lastRemoved = useAppSelector((state) => state.cart.lastRemoved);
  const announcement = useAppSelector((state) => state.cart.announcement);

  const getItemQuantity = useCallback(
    (variantId: string) =>
      entries.find((entry) => entry.variantId === variantId)?.quantity ?? 0,
    [entries]
  );

  const addItem = useCallback(
    (
      product: ProductDetail,
      variant: ProductVariantItem,
      quantity = 1,
      options?: { openDrawer?: boolean }
    ): CartMutationResult => {
      // Seed TanStack Query cache with live SSR PDP data for instant drawer display
      queryClient.setQueryData(
        queryKeys.catalog.productBySlug(country, product.slug),
        product
      );

      const liveMaxStock =
        variant.inStock && variant.isPurchasable && !variant.isOutOfStock
          ? variant.stockQuantity
          : 0;

      const { result } = addStoredCartEntry(
        entries,
        {
          productId: product.id,
          variantId: variant.id,
          slug: product.slug,
          quantity,
        },
        liveMaxStock
      );

      dispatch(
        addCartEntry({
          country,
          productId: product.id,
          variantId: variant.id,
          slug: product.slug,
          quantity,
          liveMaxStock,
          productName: product.name,
          openDrawer: options?.openDrawer ?? true,
        })
      );

      return result;
    },
    [country, dispatch, entries, queryClient]
  );

  const updateQuantity = useCallback(
    (
      variantId: string,
      nextQuantity: number,
      liveMaxStock?: number,
      productName?: string
    ) => {
      dispatch(
        updateCartEntryQuantity({
          country,
          variantId,
          nextQuantity,
          liveMaxStock,
          productName,
        })
      );
    },
    [country, dispatch]
  );

  const removeItem = useCallback(
    (variantId: string, productName?: string) => {
      dispatch(removeCartEntry({ country, variantId, productName }));
    },
    [country, dispatch]
  );

  const undoRemove = useCallback(() => {
    dispatch(undoRemoveCartEntry());
  }, [dispatch]);

  const dismissUndo = useCallback(() => {
    dispatch(dismissCartUndo());
  }, [dispatch]);

  const clearCart = useCallback(() => {
    dispatch(clearMarketCart(country));
  }, [country, dispatch]);

  const openDrawer = useCallback(() => {
    dispatch(openCartDrawer());
  }, [dispatch]);

  const closeDrawer = useCallback(() => {
    dispatch(closeCartDrawer());
  }, [dispatch]);

  return {
    entries,
    lastRemoved: lastRemoved?.country === country ? lastRemoved.entry : null,
    announcement,
    getItemQuantity,
    addItem,
    updateQuantity,
    removeItem,
    undoRemove,
    dismissUndo,
    clearCart,
    openDrawer,
    closeDrawer,
  };
}

/**
 * Hydrates minimal stored cart references against live public catalog data via
 * TanStack React Query (`useQueries`), reconciling live prices, availability, and stock limits.
 */
export function useCartLiveItems(
  country: MarketCountry,
  options?: { enabled?: boolean; overrideEntries?: readonly StoredCartEntry[] }
) {
  const dispatch = useAppDispatch();
  const hasOverride = options?.overrideEntries !== undefined;
  const reduxIsHydrated = useAppSelector((state) => state.cart.isHydrated);
  const reduxEntries = useAppSelector((state) => state.cart.carts[country]);
  const stockAdjustments = useAppSelector(
    (state) => state.cart.stockAdjustments
  );

  const isHydrated = hasOverride ? true : reduxIsHydrated;
  const entries = options?.overrideEntries ?? reduxEntries;
  const activeStockAdjustments = useMemo(
    () => (hasOverride ? {} : stockAdjustments),
    [hasOverride, stockAdjustments]
  );

  const uniqueSlugs = useMemo(() => {
    const seen = new Set<string>();
    const slugs: string[] = [];
    for (const entry of entries) {
      if (!seen.has(entry.slug)) {
        seen.add(entry.slug);
        slugs.push(entry.slug);
      }
    }
    return slugs;
  }, [entries]);

  const queriesEnabled = isHydrated && (options?.enabled ?? true);

  const productQueries = useQueries({
    queries: uniqueSlugs.map((slug) => ({
      queryKey: queryKeys.catalog.productBySlug(country, slug),
      queryFn: async ({ signal }: { signal: AbortSignal }) => {
        try {
          return await catalogApi.getProductBySlug(slug, country, signal);
        } catch (error) {
          if (
            isApiClientError(error) &&
            (error.status === 400 || error.status === 404)
          ) {
            return "not_found" as const;
          }
          throw error;
        }
      },
      enabled: queriesEnabled,
      staleTime: 30_000,
    })),
  });

  const isLoadingInitial =
    !isHydrated ||
    (queriesEnabled &&
      uniqueSlugs.length > 0 &&
      productQueries.some((q) => q.isPending && q.data === undefined));

  const isRevalidating =
    queriesEnabled && productQueries.some((q) => q.isFetching);

  const hasNetworkError =
    queriesEnabled && productQueries.some((q) => q.isError);

  const productsBySlug = useMemo(() => {
    const map = new Map<string, ProductDetail | "not_found">();
    uniqueSlugs.forEach((slug, index) => {
      const data = productQueries[index]?.data;
      if (data !== undefined) {
        map.set(slug, data);
      }
    });
    return map;
  }, [uniqueSlugs, productQueries]);

  const { items: resolvedItems, clamps } = useMemo(() => {
    if (!isHydrated || entries.length === 0) {
      return { items: [], clamps: [] };
    }
    return reconcileCartWithCatalog(
      entries,
      productsBySlug,
      country,
      activeStockAdjustments
    );
  }, [isHydrated, entries, productsBySlug, country, activeStockAdjustments]);

  useEffect(() => {
    if (!hasOverride && clamps.length > 0) {
      dispatch(applyStockClamps({ country, clamps }));
    }
  }, [clamps, country, dispatch, hasOverride]);

  const summary = useMemo(
    () => computeCartSummary(resolvedItems, country),
    [resolvedItems, country]
  );

  const refetchAll = useCallback(async () => {
    await Promise.all(productQueries.map((q) => q.refetch()));
  }, [productQueries]);

  return {
    isHydrated,
    entries,
    resolvedItems,
    summary,
    isLoadingInitial,
    isRevalidating,
    hasNetworkError,
    refetchAll,
  };
}
