import type { MarketCountry, MarketCurrency } from "../lib/market";

/**
 * Minimal reference persisted in `localStorage["japaika_cart_v1"]`.
 * Never stores prices, product titles, or stock counts so stale data can never
 * be treated as authoritative.
 */
export interface StoredCartEntry {
  productId: string;
  variantId: string;
  slug: string;
  quantity: number;
  addedAt: string;
}

export interface PersistedCartStorage {
  version: 1;
  carts: Record<MarketCountry, StoredCartEntry[]>;
  coupons?: Record<MarketCountry, string | null>;
}

export type ResolvedCartItemStatus =
  | "available"
  | "out_of_stock"
  | "unavailable";

export interface ResolvedCartItem {
  productId: string;
  variantId: string;
  slug: string;
  quantity: number;
  addedAt: string;
  status: ResolvedCartItemStatus;
  name: string;
  sku: string | null;
  variantTitle: string | null;
  optionValues: Record<string, string> | null;
  categoryName: string | null;
  imageUrl: string | null;
  imageAlt: string;
  hasCertificate: boolean;
  country: MarketCountry;
  currency: MarketCurrency;
  unitPrice: number;
  salePrice: number | null;
  effectivePrice: number;
  discountPercent: number;
  taxInclusive: boolean;
  taxLabel: string;
  taxRate: string;
  stockQuantity: number;
  isLowStock: boolean;
  adjustedFromQuantity?: number;
}

export interface CartStockClamp {
  variantId: string;
  previousQuantity: number;
  clampedQuantity: number;
}

export interface CartSummary {
  itemCount: number;
  purchasableItemCount: number;
  unavailableCount: number;
  subtotal: number;
  originalSubtotal: number;
  totalSavings: number;
  currency: MarketCurrency;
  country: MarketCountry;
}

export interface CartMutationResult {
  status: "added" | "updated" | "capped" | "out_of_stock" | "removed";
  quantity?: number;
  message: string;
}
