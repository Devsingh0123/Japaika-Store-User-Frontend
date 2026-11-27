import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import {
  addStoredCartEntry,
  createEmptyCartStorage,
  removeStoredCartEntry,
  restoreStoredCartEntry,
  updateStoredCartQuantity,
} from "@/lib/cart";
import type { MarketCountry } from "@/lib/market";
import {
  closeAllShellOverlays,
  openMobileNav,
  toggleSearchPanel,
} from "@/store/slices/ui.slice";
import type {
  CartStockClamp,
  PersistedCartStorage,
  StoredCartEntry,
} from "@/types/cart";

export interface CartState {
  isHydrated: boolean;
  carts: Record<MarketCountry, StoredCartEntry[]>;
  appliedCoupons: Record<MarketCountry, string | null>;
  couponNotice: Record<MarketCountry, string | null>;
  isDrawerOpen: boolean;
  lastRemoved: {
    country: MarketCountry;
    entry: StoredCartEntry;
  } | null;
  stockAdjustments: Record<string, number>;
  announcement: string;
}

const initialState: CartState = {
  isHydrated: false,
  carts: createEmptyCartStorage().carts,
  appliedCoupons: {
    IN: null,
    US: null,
  },
  couponNotice: {
    IN: null,
    US: null,
  },
  isDrawerOpen: false,
  lastRemoved: null,
  stockAdjustments: {},
  announcement: "",
};

/**
 * Browser-first shopping cart state partitioned by regional market (`IN` / `US`).
 * Intentionally decoupled from `authSlice` — login, OTP verification, refresh,
 * and logout never mutate or clear cart items.
 */
export const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    hydrateCart(state, action: PayloadAction<PersistedCartStorage>) {
      state.carts = {
        IN: action.payload.carts.IN,
        US: action.payload.carts.US,
      };
      state.appliedCoupons = {
        IN:
          action.payload.carts.IN.length > 0
            ? (action.payload.coupons?.IN ?? null)
            : null,
        US:
          action.payload.carts.US.length > 0
            ? (action.payload.coupons?.US ?? null)
            : null,
      };
      state.isHydrated = true;
    },

    addCartEntry(
      state,
      action: PayloadAction<{
        country: MarketCountry;
        productId: string;
        variantId: string;
        slug: string;
        quantity: number;
        liveMaxStock: number;
        productName?: string;
        openDrawer?: boolean;
      }>
    ) {
      const {
        country,
        productId,
        variantId,
        slug,
        quantity,
        liveMaxStock,
        productName,
        openDrawer = true,
      } = action.payload;

      const { entries, result } = addStoredCartEntry(
        state.carts[country],
        { productId, variantId, slug, quantity },
        liveMaxStock
      );

      state.carts[country] = entries;
      delete state.stockAdjustments[`${country}:${variantId}`];

      if (result.status !== "out_of_stock") {
        state.lastRemoved = null;
        if (openDrawer) {
          state.isDrawerOpen = true;
        }
      }

      state.announcement = productName
        ? `${productName}: ${result.message}`
        : result.message;
    },

    updateCartEntryQuantity(
      state,
      action: PayloadAction<{
        country: MarketCountry;
        variantId: string;
        nextQuantity: number;
        liveMaxStock?: number;
        productName?: string;
      }>
    ) {
      const { country, variantId, nextQuantity, liveMaxStock, productName } =
        action.payload;

      const { entries, result } = updateStoredCartQuantity(
        state.carts[country],
        variantId,
        nextQuantity,
        liveMaxStock
      );

      state.carts[country] = entries;
      if (entries.length === 0) {
        state.appliedCoupons[country] = null;
        state.couponNotice[country] = null;
      }
      delete state.stockAdjustments[`${country}:${variantId}`];
      state.announcement = productName
        ? `${productName}: ${result.message}`
        : result.message;
    },

    removeCartEntry(
      state,
      action: PayloadAction<{
        country: MarketCountry;
        variantId: string;
        productName?: string;
      }>
    ) {
      const { country, variantId, productName } = action.payload;
      const { entries, removedEntry } = removeStoredCartEntry(
        state.carts[country],
        variantId
      );

      state.carts[country] = entries;
      if (entries.length === 0) {
        state.appliedCoupons[country] = null;
        state.couponNotice[country] = null;
      }
      delete state.stockAdjustments[`${country}:${variantId}`];

      if (removedEntry) {
        state.lastRemoved = { country, entry: removedEntry };
        state.announcement = productName
          ? `Removed ${productName} from your cart.`
          : "Removed item from your cart.";
      }
    },

    undoRemoveCartEntry(state) {
      if (!state.lastRemoved) {
        return;
      }

      const { country, entry } = state.lastRemoved;
      state.carts[country] = restoreStoredCartEntry(state.carts[country], entry);
      state.lastRemoved = null;
      state.announcement = "Restored item to your cart.";
    },

    dismissCartUndo(state) {
      state.lastRemoved = null;
    },

    clearMarketCart(state, action: PayloadAction<MarketCountry>) {
      const country = action.payload;
      state.carts[country] = [];
      state.appliedCoupons[country] = null;
      state.couponNotice[country] = null;
      if (state.lastRemoved?.country === country) {
        state.lastRemoved = null;
      }
      for (const key of Object.keys(state.stockAdjustments)) {
        if (key.startsWith(`${country}:`)) {
          delete state.stockAdjustments[key];
        }
      }
      state.announcement = "Cleared all items from your cart.";
    },

    setAppliedCoupon(
      state,
      action: PayloadAction<{
        country: MarketCountry;
        code: string;
        announcement?: string;
      }>
    ) {
      const { country, code, announcement } = action.payload;
      state.appliedCoupons[country] = code;
      state.couponNotice[country] = null;
      state.announcement = announcement ?? `Applied coupon ${code}.`;
    },

    clearAppliedCoupon(
      state,
      action: PayloadAction<{
        country: MarketCountry;
        notice?: string | null;
        announcement?: string;
      }>
    ) {
      const { country, notice = null, announcement } = action.payload;
      const previousCode = state.appliedCoupons[country];
      state.appliedCoupons[country] = null;
      state.couponNotice[country] = notice;
      if (announcement) {
        state.announcement = announcement;
      } else if (previousCode) {
        state.announcement = `Removed coupon ${previousCode}.`;
      }
    },

    dismissCouponNotice(state, action: PayloadAction<MarketCountry>) {
      state.couponNotice[action.payload] = null;
    },

    applyStockClamps(
      state,
      action: PayloadAction<{
        country: MarketCountry;
        clamps: CartStockClamp[];
      }>
    ) {
      const { country, clamps } = action.payload;
      if (clamps.length === 0) {
        return;
      }

      const clampMap = new Map(clamps.map((c) => [c.variantId, c]));
      state.carts[country] = state.carts[country].map((entry) => {
        const clamp = clampMap.get(entry.variantId);
        if (!clamp) {
          return entry;
        }
        state.stockAdjustments[`${country}:${entry.variantId}`] =
          clamp.previousQuantity;
        return {
          ...entry,
          quantity: clamp.clampedQuantity,
        };
      });

      state.announcement =
        clamps.length === 1
          ? "Adjusted an item quantity to match available stock."
          : `Adjusted ${clamps.length} item quantities to match available stock.`;
    },

    openCartDrawer(state) {
      state.isDrawerOpen = true;
    },

    closeCartDrawer(state) {
      state.isDrawerOpen = false;
      state.lastRemoved = null;
    },

    toggleCartDrawer(state) {
      const next = !state.isDrawerOpen;
      state.isDrawerOpen = next;
      if (!next) {
        state.lastRemoved = null;
      }
    },

    clearCartAnnouncement(state) {
      state.announcement = "";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(openMobileNav, (state) => {
        state.isDrawerOpen = false;
      })
      .addCase(toggleSearchPanel, (state) => {
        state.isDrawerOpen = false;
      })
      .addCase(closeAllShellOverlays, (state) => {
        state.isDrawerOpen = false;
      });
  },
});

export const {
  hydrateCart,
  addCartEntry,
  updateCartEntryQuantity,
  removeCartEntry,
  undoRemoveCartEntry,
  dismissCartUndo,
  clearMarketCart,
  setAppliedCoupon,
  clearAppliedCoupon,
  dismissCouponNotice,
  applyStockClamps,
  openCartDrawer,
  closeCartDrawer,
  toggleCartDrawer,
  clearCartAnnouncement,
} = cartSlice.actions;

export const cartReducer = cartSlice.reducer;
