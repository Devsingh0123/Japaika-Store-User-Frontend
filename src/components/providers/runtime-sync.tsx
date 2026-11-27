"use client";

import { useEffect, useRef } from "react";
import { AUTH_SESSION_HINT_KEY } from "@/lib/auth-helpers";
import {
  CART_STORAGE_KEY,
  CART_STORAGE_VERSION,
  parseStoredCart,
  serializeStoredCart,
} from "@/lib/cart";
import {
  WISHLIST_STORAGE_KEY,
  WISHLIST_STORAGE_VERSION,
  parseStoredWishlist,
  serializeStoredWishlist,
} from "@/lib/wishlist";
import { readAuthSessionHint, useAuthSession } from "@/hooks/use-auth";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { hydrateCart } from "@/store/slices/cart.slice";
import { hydrateWishlist } from "@/store/slices/wishlist.slice";

function readCartFromLocalStorage() {
  if (typeof window === "undefined") {
    return parseStoredCart(null);
  }
  try {
    return parseStoredCart(window.localStorage.getItem(CART_STORAGE_KEY));
  } catch {
    return parseStoredCart(null);
  }
}

function readWishlistFromLocalStorage() {
  if (typeof window === "undefined") {
    return parseStoredWishlist(null);
  }
  try {
    return parseStoredWishlist(
      window.localStorage.getItem(WISHLIST_STORAGE_KEY)
    );
  } catch {
    return parseStoredWishlist(null);
  }
}

/**
 * Coordinates browser-side runtime hydration & cross-tab sync for:
 * 1. Auth session hint (`japaika_session_hint`)
 * 2. Browser-first cart references (`japaika_cart_v1`)
 * 3. Browser-first wishlist references (`japaika_wishlist_v1`)
 *
 * All three subsystems are strictly independent: auth changes never mutate cart or wishlist state.
 */
export function RuntimeSync() {
  const dispatch = useAppDispatch();
  const { restoreSession, clearLocalSession } = useAuthSession();

  const isCartHydrated = useAppSelector((state) => state.cart.isHydrated);
  const carts = useAppSelector((state) => state.cart.carts);
  const appliedCoupons = useAppSelector((state) => state.cart.appliedCoupons);
  const lastSerializedCartRef = useRef<string | null>(null);

  const isWishlistHydrated = useAppSelector(
    (state) => state.wishlist.isHydrated
  );
  const wishlists = useAppSelector((state) => state.wishlist.wishlists);
  const lastSerializedWishlistRef = useRef<string | null>(null);

  // 1. Hydrate minimal cart & wishlist entries from localStorage on mount
  useEffect(() => {
    const parsedCart = readCartFromLocalStorage();
    lastSerializedCartRef.current = serializeStoredCart(parsedCart);
    dispatch(hydrateCart(parsedCart));

    const parsedWishlist = readWishlistFromLocalStorage();
    lastSerializedWishlistRef.current = serializeStoredWishlist(parsedWishlist);
    dispatch(hydrateWishlist(parsedWishlist));
  }, [dispatch]);

  // 2. Persist cart updates back to localStorage once hydrated
  useEffect(() => {
    if (!isCartHydrated || typeof window === "undefined") {
      return;
    }

    const serialized = serializeStoredCart({
      version: CART_STORAGE_VERSION,
      carts,
      coupons: appliedCoupons,
    });

    if (serialized === lastSerializedCartRef.current) {
      return;
    }

    lastSerializedCartRef.current = serialized;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota or private browsing errors cleanly
    }
  }, [isCartHydrated, carts, appliedCoupons]);

  // 3. Persist wishlist updates back to localStorage once hydrated
  useEffect(() => {
    if (!isWishlistHydrated || typeof window === "undefined") {
      return;
    }

    const serialized = serializeStoredWishlist({
      version: WISHLIST_STORAGE_VERSION,
      wishlists,
    });

    if (serialized === lastSerializedWishlistRef.current) {
      return;
    }

    lastSerializedWishlistRef.current = serialized;
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota or private browsing errors cleanly
    }
  }, [isWishlistHydrated, wishlists]);

  // 4. Hydrate auth session hint on mount & listen for cross-tab storage events
  useEffect(() => {
    let cancelled = false;

    async function hydrateSessionOnMount() {
      if (!readAuthSessionHint()) {
        await Promise.resolve();
        if (!cancelled) {
          clearLocalSession();
        }
        return;
      }

      await restoreSession({ force: true });
    }

    void hydrateSessionOnMount();

    function handleStorage(event: StorageEvent) {
      if (event.key === AUTH_SESSION_HINT_KEY) {
        if (event.newValue === "1") {
          void restoreSession({ force: true });
        } else {
          clearLocalSession();
        }
        return;
      }

      if (event.key === CART_STORAGE_KEY) {
        const parsed = parseStoredCart(event.newValue);
        lastSerializedCartRef.current = serializeStoredCart(parsed);
        dispatch(hydrateCart(parsed));
        return;
      }

      if (event.key === WISHLIST_STORAGE_KEY) {
        const parsed = parseStoredWishlist(event.newValue);
        lastSerializedWishlistRef.current = serializeStoredWishlist(parsed);
        dispatch(hydrateWishlist(parsed));
      }
    }

    window.addEventListener("storage", handleStorage);
    return () => {
      cancelled = true;
      window.removeEventListener("storage", handleStorage);
    };
  }, [clearLocalSession, dispatch, restoreSession]);

  return null;
}
