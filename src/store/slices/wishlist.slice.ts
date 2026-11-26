import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { MarketCountry } from "@/lib/market";
import {
  createEmptyWishlistStorage,
  removeStoredWishlistEntry,
  restoreStoredWishlistEntry,
  toggleStoredWishlistEntry,
} from "@/lib/wishlist";
import type {
  PersistedWishlistStorage,
  StoredWishlistEntry,
} from "@/types/wishlist";

export interface WishlistState {
  isHydrated: boolean;
  wishlists: Record<MarketCountry, StoredWishlistEntry[]>;
  lastRemoved: {
    country: MarketCountry;
    entry: StoredWishlistEntry;
  } | null;
  announcement: string;
}

const initialState: WishlistState = {
  isHydrated: false,
  wishlists: createEmptyWishlistStorage().wishlists,
  lastRemoved: null,
  announcement: "",
};

/**
 * Browser-first wishlist state partitioned by regional market (`IN` / `US`).
 * Completely decoupled from `authSlice` and `cartSlice` — login/logout never
 * alters saved wishlist items.
 */
export const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {
    hydrateWishlist(state, action: PayloadAction<PersistedWishlistStorage>) {
      state.wishlists = {
        IN: action.payload.wishlists.IN,
        US: action.payload.wishlists.US,
      };
      state.isHydrated = true;
    },

    toggleWishlistEntry(
      state,
      action: PayloadAction<{
        country: MarketCountry;
        productId: string;
        slug: string;
        variantId?: string | null;
        productName?: string;
      }>
    ) {
      const { country, productId, slug, variantId, productName } =
        action.payload;
      const { entries, action: toggleAction, removedEntry } =
        toggleStoredWishlistEntry(state.wishlists[country], {
          productId,
          slug,
          variantId,
        });

      state.wishlists[country] = entries;

      if (toggleAction === "added") {
        state.lastRemoved = null;
        state.announcement = productName
          ? `Saved ${productName} to your wishlist.`
          : "Saved item to your wishlist.";
      } else {
        if (removedEntry) {
          state.lastRemoved = { country, entry: removedEntry };
        }
        state.announcement = productName
          ? `Removed ${productName} from your wishlist.`
          : "Removed item from your wishlist.";
      }
    },

    removeWishlistEntry(
      state,
      action: PayloadAction<{
        country: MarketCountry;
        productId: string;
        productName?: string;
      }>
    ) {
      const { country, productId, productName } = action.payload;
      const { entries, removedEntry } = removeStoredWishlistEntry(
        state.wishlists[country],
        productId
      );

      state.wishlists[country] = entries;
      if (removedEntry) {
        state.lastRemoved = { country, entry: removedEntry };
        state.announcement = productName
          ? `Removed ${productName} from your wishlist.`
          : "Removed item from your wishlist.";
      }
    },

    undoRemoveWishlistEntry(state) {
      if (!state.lastRemoved) {
        return;
      }

      const { country, entry } = state.lastRemoved;
      state.wishlists[country] = restoreStoredWishlistEntry(
        state.wishlists[country],
        entry
      );
      state.lastRemoved = null;
      state.announcement = "Restored item to your wishlist.";
    },

    dismissWishlistUndo(state) {
      state.lastRemoved = null;
    },

    clearMarketWishlist(state, action: PayloadAction<MarketCountry>) {
      const country = action.payload;
      state.wishlists[country] = [];
      if (state.lastRemoved?.country === country) {
        state.lastRemoved = null;
      }
      state.announcement = "Cleared all items from your wishlist.";
    },

    clearWishlistAnnouncement(state) {
      state.announcement = "";
    },
  },
});

export const {
  hydrateWishlist,
  toggleWishlistEntry,
  removeWishlistEntry,
  undoRemoveWishlistEntry,
  dismissWishlistUndo,
  clearMarketWishlist,
  clearWishlistAnnouncement,
} = wishlistSlice.actions;

export const wishlistReducer = wishlistSlice.reducer;
