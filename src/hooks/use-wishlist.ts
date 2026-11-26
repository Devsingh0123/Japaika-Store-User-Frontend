"use client";

import { useCallback, useMemo } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { isApiClientError } from "@/lib/api/axios";
import { catalogApi } from "@/lib/api/catalog.api";
import type { MarketCountry } from "@/lib/market";
import { queryKeys } from "@/lib/query/query-keys";
import { reconcileWishlistWithCatalog } from "@/lib/wishlist";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearMarketWishlist,
  dismissWishlistUndo,
  removeWishlistEntry,
  toggleWishlistEntry,
  undoRemoveWishlistEntry,
} from "@/store/slices/wishlist.slice";
import type { ProductDetail } from "@/types/catalog";

/**
 * Lightweight Redux-only hook for Header & MobileNavDrawer wishlist counts.
 * Performs zero API requests during normal storefront browsing.
 */
export function useWishlistBadge(country: MarketCountry) {
  const isHydrated = useAppSelector((state) => state.wishlist.isHydrated);
  const itemCount = useAppSelector(
    (state) => state.wishlist.wishlists[country].length
  );

  return {
    itemCount,
    isHydrated,
  };
}

/**
 * Lean selector + toggle hook for ProductCard & PDP Heart buttons.
 * Re-renders only when the specific product's saved boolean changes.
 */
export function useWishlistToggle(country: MarketCountry, productId: string) {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  const isHydrated = useAppSelector((state) => state.wishlist.isHydrated);
  const isSaved = useAppSelector((state) =>
    state.wishlist.wishlists[country].some(
      (entry) => entry.productId === productId
    )
  );

  const toggle = useCallback(
    (params: {
      slug: string;
      variantId?: string | null;
      productName?: string;
      product?: ProductDetail;
    }) => {
      if (params.product) {
        queryClient.setQueryData(
          queryKeys.catalog.productBySlug(country, params.product.slug),
          params.product
        );
      }

      dispatch(
        toggleWishlistEntry({
          country,
          productId,
          slug: params.slug,
          variantId: params.variantId ?? null,
          productName: params.productName,
        })
      );
    },
    [country, dispatch, productId, queryClient]
  );

  return {
    isSaved: isHydrated ? isSaved : false,
    isHydrated,
    toggle,
  };
}

/**
 * Hydrates minimal stored wishlist references against live public catalog data via
 * TanStack React Query (`useQueries`), sharing the exact same query cache as Cart.
 */
export function useWishlistLiveItems(country: MarketCountry) {
  const dispatch = useAppDispatch();
  const isHydrated = useAppSelector((state) => state.wishlist.isHydrated);
  const entries = useAppSelector((state) => state.wishlist.wishlists[country]);
  const lastRemoved = useAppSelector((state) => state.wishlist.lastRemoved);
  const announcement = useAppSelector((state) => state.wishlist.announcement);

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
      enabled: isHydrated,
      staleTime: 30_000,
    })),
  });

  const isLoadingInitial =
    !isHydrated ||
    (uniqueSlugs.length > 0 &&
      productQueries.some((q) => q.isPending && q.data === undefined));

  const hasNetworkError = productQueries.some((q) => q.isError);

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

  const resolvedItems = useMemo(() => {
    if (!isHydrated || entries.length === 0) {
      return [];
    }
    return reconcileWishlistWithCatalog(entries, productsBySlug, country);
  }, [isHydrated, entries, productsBySlug, country]);

  const removeItem = useCallback(
    (productId: string, productName?: string) => {
      dispatch(removeWishlistEntry({ country, productId, productName }));
    },
    [country, dispatch]
  );

  const undoRemove = useCallback(() => {
    dispatch(undoRemoveWishlistEntry());
  }, [dispatch]);

  const dismissUndo = useCallback(() => {
    dispatch(dismissWishlistUndo());
  }, [dispatch]);

  const clearWishlist = useCallback(() => {
    dispatch(clearMarketWishlist(country));
  }, [country, dispatch]);

  const refetchAll = useCallback(async () => {
    await Promise.all(productQueries.map((q) => q.refetch()));
  }, [productQueries]);

  return {
    isHydrated,
    entries,
    resolvedItems,
    isLoadingInitial,
    hasNetworkError,
    lastRemoved: lastRemoved?.country === country ? lastRemoved.entry : null,
    announcement,
    removeItem,
    undoRemove,
    dismissUndo,
    clearWishlist,
    refetchAll,
  };
}
