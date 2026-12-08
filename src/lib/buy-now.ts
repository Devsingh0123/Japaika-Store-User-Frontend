import {
  localizePath,
  parseCountryParam,
  type MarketCountry,
} from "./market";
import type { StoredCartEntry } from "../types/cart";

export const BUY_NOW_STORAGE_KEY = "japaika_buy_now_v1";

export type CheckoutMode = "cart" | "buy-now";

export interface BuyNowSessionItem extends StoredCartEntry {
  country: MarketCountry;
}

const MAX_QUANTITY = 99;

export function parseCheckoutMode(
  raw: string | null | undefined
): CheckoutMode {
  return typeof raw === "string" && raw.trim().toLowerCase() === "buy-now"
    ? "buy-now"
    : "cart";
}

export function buildBuyNowCheckoutPath(country: MarketCountry): string {
  return `${localizePath("/checkout", country)}?mode=buy-now`;
}

export function parseBuyNowItem(raw: string | null): BuyNowSessionItem | null {
  if (!raw || typeof raw !== "string") {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const country = parseCountryParam(
      typeof parsed.country === "string" ? parsed.country : null
    );
    const productId =
      typeof parsed.productId === "string" ? parsed.productId.trim() : "";
    const variantId =
      typeof parsed.variantId === "string" ? parsed.variantId.trim() : "";
    const slug =
      typeof parsed.slug === "string" ? parsed.slug.trim().toLowerCase() : "";
    const rawQty = Number(parsed.quantity);

    if (
      !country ||
      !productId ||
      !variantId ||
      !slug ||
      !Number.isFinite(rawQty) ||
      rawQty < 1
    ) {
      return null;
    }

    return {
      country,
      productId,
      variantId,
      slug,
      quantity: Math.min(MAX_QUANTITY, Math.floor(rawQty)),
      addedAt:
        typeof parsed.addedAt === "string" && parsed.addedAt.trim()
          ? parsed.addedAt.trim()
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedItem: BuyNowSessionItem | null = null;

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function saveBuyNowItem(item: BuyNowSessionItem): void {
  const normalized: BuyNowSessionItem = {
    country: item.country,
    productId: item.productId.trim(),
    variantId: item.variantId.trim(),
    slug: item.slug.trim().toLowerCase(),
    quantity: Math.min(
      MAX_QUANTITY,
      Math.max(1, Math.floor(item.quantity || 1))
    ),
    addedAt: item.addedAt?.trim() || new Date().toISOString(),
  };

  const raw = JSON.stringify(normalized);
  cachedRaw = raw;
  cachedItem = normalized;

  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(BUY_NOW_STORAGE_KEY, raw);
    } catch {
      // Fall back to in-memory cache when sessionStorage is unavailable
    }
  }

  notifyListeners();
}

export function clearBuyNowItem(): void {
  cachedRaw = null;
  cachedItem = null;

  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem(BUY_NOW_STORAGE_KEY);
    } catch {
      // Ignore storage removal failures
    }
  }

  notifyListeners();
}

export function subscribeBuyNow(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getBuyNowSnapshot(): BuyNowSessionItem | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(BUY_NOW_STORAGE_KEY);
    if (raw === cachedRaw) {
      return cachedItem;
    }
    cachedRaw = raw;
    cachedItem = parseBuyNowItem(raw);
    return cachedItem;
  } catch {
    return cachedItem;
  }
}

export function getBuyNowServerSnapshot(): undefined {
  return undefined;
}
