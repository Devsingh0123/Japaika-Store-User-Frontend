import type { MarketCountry, MarketCurrency } from "../lib/market";
import type { ProductDetail, ProductVariantItem } from "./catalog";

/**
 * Minimal reference persisted in `localStorage["japaika_wishlist_v1"]`.
 * Never stores prices, product titles, or stock counts so stale data can never
 * be treated as authoritative.
 */
export interface StoredWishlistEntry {
  productId: string;
  slug: string;
  variantId: string | null;
  addedAt: string;
}

export interface PersistedWishlistStorage {
  version: 1;
  wishlists: Record<MarketCountry, StoredWishlistEntry[]>;
}

export type ResolvedWishlistItemStatus =
  | "available"
  | "select_variant"
  | "out_of_stock"
  | "unavailable";

export interface ResolvedWishlistItem {
  productId: string;
  slug: string;
  variantId: string | null;
  addedAt: string;
  status: ResolvedWishlistItemStatus;
  name: string;
  categoryName: string | null;
  imageUrl: string | null;
  imageAlt: string;
  hasCertificate: boolean;
  country: MarketCountry;
  currency: MarketCurrency;
  unitPrice: number;
  salePrice: number | null;
  effectivePrice: number;
  minPrice: number;
  maxPrice: number;
  hasPriceRange: boolean;
  discountPercent: number;
  variantTitle: string | null;
  optionValues: Record<string, string> | null;
  sku: string | null;
  stockQuantity: number;
  isLowStock: boolean;
  product: ProductDetail | null;
  resolvedVariant: ProductVariantItem | null;
}
