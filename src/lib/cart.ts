import {
  getCurrencyForCountry,
  type MarketCountry,
} from "./market";
import { isValidCouponCodeFormat, normalizeCouponCode } from "./coupon-helpers";
import type {
  CartMutationResult,
  CartStockClamp,
  CartSummary,
  PersistedCartStorage,
  ResolvedCartItem,
  StoredCartEntry,
} from "../types/cart";
import type { ProductDetail } from "../types/catalog";

export const CART_STORAGE_KEY = "japaika_cart_v1";
export const CART_STORAGE_VERSION = 1 as const;

const MAX_FALLBACK_QUANTITY = 99;

export function createEmptyCartStorage(): PersistedCartStorage {
  return {
    version: CART_STORAGE_VERSION,
    carts: {
      IN: [],
      US: [],
    },
    coupons: {
      IN: null,
      US: null,
    },
  };
}

function sanitizeStoredCouponCode(raw: unknown): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const normalized = normalizeCouponCode(raw);
  return isValidCouponCodeFormat(normalized) ? normalized : null;
}

function sanitizeStoredEntry(raw: unknown): StoredCartEntry | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  const productId =
    typeof candidate.productId === "string" ? candidate.productId.trim() : "";
  const variantId =
    typeof candidate.variantId === "string" ? candidate.variantId.trim() : "";
  const slug =
    typeof candidate.slug === "string"
      ? candidate.slug.trim().toLowerCase()
      : "";
  const rawQuantity = Number(candidate.quantity);

  if (
    !productId ||
    !variantId ||
    !slug ||
    !Number.isFinite(rawQuantity) ||
    rawQuantity < 1
  ) {
    return null;
  }

  const quantity = Math.min(MAX_FALLBACK_QUANTITY, Math.floor(rawQuantity));
  const addedAt =
    typeof candidate.addedAt === "string" && candidate.addedAt.trim()
      ? candidate.addedAt.trim()
      : new Date().toISOString();

  return {
    productId,
    variantId,
    slug,
    quantity,
    addedAt,
  };
}

function sanitizeMarketBucket(rawBucket: unknown): StoredCartEntry[] {
  if (!Array.isArray(rawBucket)) {
    return [];
  }

  const seenVariantIds = new Set<string>();
  const sanitized: StoredCartEntry[] = [];

  for (const rawItem of rawBucket) {
    const entry = sanitizeStoredEntry(rawItem);
    if (!entry || seenVariantIds.has(entry.variantId)) {
      continue;
    }
    seenVariantIds.add(entry.variantId);
    sanitized.push(entry);
  }

  return sanitized;
}

/**
 * Safely parses `localStorage["japaika_cart_v1"]`, dropping malformed entries,
 * deduplicating variant IDs, and falling back to an empty cart on corruption.
 */
export function parseStoredCart(raw: string | null): PersistedCartStorage {
  if (!raw || typeof raw !== "string") {
    return createEmptyCartStorage();
  }

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      parsed.version !== CART_STORAGE_VERSION ||
      !parsed.carts ||
      typeof parsed.carts !== "object"
    ) {
      return createEmptyCartStorage();
    }

    const cartsObj = parsed.carts as Record<string, unknown>;
    const couponsObj =
      parsed.coupons && typeof parsed.coupons === "object"
        ? (parsed.coupons as Record<string, unknown>)
        : {};

    const inEntries = sanitizeMarketBucket(cartsObj.IN);
    const usEntries = sanitizeMarketBucket(cartsObj.US);

    return {
      version: CART_STORAGE_VERSION,
      carts: {
        IN: inEntries,
        US: usEntries,
      },
      coupons: {
        IN: inEntries.length > 0 ? sanitizeStoredCouponCode(couponsObj.IN) : null,
        US: usEntries.length > 0 ? sanitizeStoredCouponCode(couponsObj.US) : null,
      },
    };
  } catch {
    return createEmptyCartStorage();
  }
}

export function serializeStoredCart(storage: PersistedCartStorage): string {
  return JSON.stringify({
    version: CART_STORAGE_VERSION,
    carts: {
      IN: storage.carts.IN,
      US: storage.carts.US,
    },
    coupons: {
      IN: storage.coupons?.IN ?? null,
      US: storage.coupons?.US ?? null,
    },
  });
}

export interface AddCartEntryInput {
  productId: string;
  variantId: string;
  slug: string;
  quantity: number;
  addedAt?: string;
}

export function addStoredCartEntry(
  entries: readonly StoredCartEntry[],
  incoming: AddCartEntryInput,
  liveMaxStock: number
): { entries: StoredCartEntry[]; result: CartMutationResult } {
  const safeMax = Number.isFinite(liveMaxStock) ? Math.floor(liveMaxStock) : 0;
  if (safeMax <= 0) {
    return {
      entries: [...entries],
      result: {
        status: "out_of_stock",
        message: "This piece is currently out of stock.",
      },
    };
  }

  const requestedQty = Math.max(1, Math.floor(incoming.quantity || 1));
  const existingIndex = entries.findIndex(
    (entry) => entry.variantId === incoming.variantId
  );

  if (existingIndex === -1) {
    const finalQty = Math.min(requestedQty, safeMax);
    const nextEntry: StoredCartEntry = {
      productId: incoming.productId,
      variantId: incoming.variantId,
      slug: incoming.slug.trim().toLowerCase(),
      quantity: finalQty,
      addedAt: incoming.addedAt ?? new Date().toISOString(),
    };

    const wasCapped = finalQty < requestedQty;
    return {
      entries: [nextEntry, ...entries],
      result: {
        status: wasCapped ? "capped" : "added",
        quantity: finalQty,
        message: wasCapped
          ? `Added ${finalQty} to your cart (maximum available stock).`
          : "Added to your cart.",
      },
    };
  }

  const existing = entries[existingIndex];
  const desiredQty = existing.quantity + requestedQty;
  const clampedQty = Math.min(desiredQty, safeMax);

  if (existing.quantity >= safeMax) {
    return {
      entries: [...entries],
      result: {
        status: "capped",
        quantity: existing.quantity,
        message: `Maximum available stock (${safeMax}) is already in your cart.`,
      },
    };
  }

  const nextEntries = entries.map((entry, idx) =>
    idx === existingIndex
      ? {
          ...entry,
          slug: incoming.slug.trim().toLowerCase(),
          quantity: clampedQty,
        }
      : entry
  );

  const wasCapped = clampedQty < desiredQty;
  return {
    entries: nextEntries,
    result: {
      status: wasCapped ? "capped" : "updated",
      quantity: clampedQty,
      message: wasCapped
        ? `Updated quantity to ${clampedQty} (maximum available stock).`
        : `Updated quantity to ${clampedQty}.`,
    },
  };
}

export function updateStoredCartQuantity(
  entries: readonly StoredCartEntry[],
  variantId: string,
  nextQuantity: number,
  liveMaxStock?: number
): { entries: StoredCartEntry[]; result: CartMutationResult } {
  const existing = entries.find((entry) => entry.variantId === variantId);
  if (!existing) {
    return {
      entries: [...entries],
      result: { status: "removed", message: "Item is no longer in your cart." },
    };
  }

  const floored = Math.floor(nextQuantity);
  if (!Number.isFinite(floored) || floored <= 0) {
    return {
      entries: entries.filter((entry) => entry.variantId !== variantId),
      result: { status: "removed", message: "Item removed from your cart." },
    };
  }

  if (typeof liveMaxStock === "number" && Number.isFinite(liveMaxStock)) {
    const safeMax = Math.floor(liveMaxStock);
    if (safeMax <= 0) {
      return {
        entries: [...entries],
        result: {
          status: "out_of_stock",
          quantity: existing.quantity,
          message: "This piece is currently out of stock.",
        },
      };
    }

    const clamped = Math.min(floored, safeMax);
    const wasCapped = clamped < floored;
    return {
      entries: entries.map((entry) =>
        entry.variantId === variantId ? { ...entry, quantity: clamped } : entry
      ),
      result: {
        status: wasCapped ? "capped" : "updated",
        quantity: clamped,
        message: wasCapped
          ? `Only ${safeMax} available in stock.`
          : `Updated quantity to ${clamped}.`,
      },
    };
  }

  const bounded = Math.min(floored, MAX_FALLBACK_QUANTITY);
  return {
    entries: entries.map((entry) =>
      entry.variantId === variantId ? { ...entry, quantity: bounded } : entry
    ),
    result: {
      status: "updated",
      quantity: bounded,
      message: `Updated quantity to ${bounded}.`,
    },
  };
}

export function removeStoredCartEntry(
  entries: readonly StoredCartEntry[],
  variantId: string
): { entries: StoredCartEntry[]; removedEntry: StoredCartEntry | null } {
  const removedEntry =
    entries.find((entry) => entry.variantId === variantId) ?? null;
  if (!removedEntry) {
    return { entries: [...entries], removedEntry: null };
  }

  return {
    entries: entries.filter((entry) => entry.variantId !== variantId),
    removedEntry,
  };
}

export function restoreStoredCartEntry(
  entries: readonly StoredCartEntry[],
  entry: StoredCartEntry
): StoredCartEntry[] {
  if (entries.some((item) => item.variantId === entry.variantId)) {
    return [...entries];
  }
  return [entry, ...entries];
}

function getPrimaryProductImage(product: ProductDetail): {
  url: string | null;
  alt: string;
} {
  const primaryImage =
    product.media.find((m) => m.mediaType === "image" && m.isPrimary) ??
    product.media.find((m) => m.mediaType === "image");

  if (primaryImage) {
    return {
      url: primaryImage.mediaUrl,
      alt: primaryImage.altText?.trim() || product.name,
    };
  }

  const videoThumb = product.media.find((m) => m.thumbnailUrl);
  if (videoThumb?.thumbnailUrl) {
    return {
      url: videoThumb.thumbnailUrl,
      alt: videoThumb.altText?.trim() || product.name,
    };
  }

  return { url: null, alt: product.name };
}

function formatSlugFallbackName(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export interface CartReconciliationResult {
  items: ResolvedCartItem[];
  clamps: CartStockClamp[];
}

/**
 * Reconciles minimal `localStorage` cart entries against live public catalog responses.
 * - Live pricing, discounts, and variant metadata always override any client state.
 * - Quantities exceeding live stock are flagged in `clamps` for automatic persistence.
 * - Out-of-stock and 404/removed items are marked clearly and excluded from subtotals.
 */
export function reconcileCartWithCatalog(
  entries: readonly StoredCartEntry[],
  productsBySlug: ReadonlyMap<string, ProductDetail | "not_found">,
  country: MarketCountry,
  stockAdjustments: Readonly<Record<string, number>> = {}
): CartReconciliationResult {
  const currency = getCurrencyForCountry(country);
  const items: ResolvedCartItem[] = [];
  const clamps: CartStockClamp[] = [];

  for (const entry of entries) {
    const liveProduct = productsBySlug.get(entry.slug);
    const adjustmentKey = `${country}:${entry.variantId}`;
    const existingAdjustment = stockAdjustments[adjustmentKey];

    if (!liveProduct || liveProduct === "not_found") {
      items.push({
        productId: entry.productId,
        variantId: entry.variantId,
        slug: entry.slug,
        quantity: entry.quantity,
        addedAt: entry.addedAt,
        status: "unavailable",
        name: formatSlugFallbackName(entry.slug),
        sku: null,
        variantTitle: null,
        optionValues: null,
        categoryName: null,
        imageUrl: null,
        imageAlt: formatSlugFallbackName(entry.slug),
        hasCertificate: false,
        country,
        currency,
        unitPrice: 0,
        salePrice: null,
        effectivePrice: 0,
        discountPercent: 0,
        taxInclusive: true,
        taxLabel: "Tax",
        taxRate: "0.00",
        stockQuantity: 0,
        isLowStock: false,
      });
      continue;
    }

    const variant = liveProduct.variants.find((v) => v.id === entry.variantId);
    const primaryImage = getPrimaryProductImage(liveProduct);

    if (!variant) {
      items.push({
        productId: liveProduct.id,
        variantId: entry.variantId,
        slug: liveProduct.slug,
        quantity: entry.quantity,
        addedAt: entry.addedAt,
        status: "unavailable",
        name: liveProduct.name,
        sku: null,
        variantTitle: null,
        optionValues: null,
        categoryName: liveProduct.category.name,
        imageUrl: primaryImage.url,
        imageAlt: primaryImage.alt,
        hasCertificate: Boolean(liveProduct.certificate),
        country,
        currency,
        unitPrice: 0,
        salePrice: null,
        effectivePrice: 0,
        discountPercent: 0,
        taxInclusive: liveProduct.tax.taxInclusive,
        taxLabel: liveProduct.tax.label,
        taxRate: liveProduct.tax.rate,
        stockQuantity: 0,
        isLowStock: false,
      });
      continue;
    }

    const unitPrice = Number(variant.price) || 0;
    const salePrice =
      variant.salePrice !== null ? Number(variant.salePrice) : null;
    const effectivePrice =
      Number(variant.effectivePrice) || (salePrice ?? unitPrice) || 0;

    const isOutOfStock =
      variant.isOutOfStock ||
      !variant.inStock ||
      !variant.isPurchasable ||
      variant.stockQuantity <= 0;

    if (isOutOfStock) {
      items.push({
        productId: liveProduct.id,
        variantId: variant.id,
        slug: liveProduct.slug,
        quantity: entry.quantity,
        addedAt: entry.addedAt,
        status: "out_of_stock",
        name: liveProduct.name,
        sku: variant.sku,
        variantTitle: variant.title,
        optionValues: variant.optionValues,
        categoryName: liveProduct.category.name,
        imageUrl: primaryImage.url,
        imageAlt: primaryImage.alt,
        hasCertificate: Boolean(liveProduct.certificate),
        country: variant.country,
        currency: variant.currency,
        unitPrice,
        salePrice,
        effectivePrice,
        discountPercent: variant.discountPercent,
        taxInclusive: liveProduct.tax.taxInclusive,
        taxLabel: liveProduct.tax.label,
        taxRate: liveProduct.tax.rate,
        stockQuantity: 0,
        isLowStock: false,
      });
      continue;
    }

    let effectiveQuantity = entry.quantity;
    let adjustedFromQuantity = existingAdjustment;

    if (entry.quantity > variant.stockQuantity) {
      clamps.push({
        variantId: variant.id,
        previousQuantity: entry.quantity,
        clampedQuantity: variant.stockQuantity,
      });
      adjustedFromQuantity = entry.quantity;
      effectiveQuantity = variant.stockQuantity;
    }

    items.push({
      productId: liveProduct.id,
      variantId: variant.id,
      slug: liveProduct.slug,
      quantity: effectiveQuantity,
      addedAt: entry.addedAt,
      status: "available",
      name: liveProduct.name,
      sku: variant.sku,
      variantTitle: variant.title,
      optionValues: variant.optionValues,
      categoryName: liveProduct.category.name,
      imageUrl: primaryImage.url,
      imageAlt: primaryImage.alt,
      hasCertificate: Boolean(liveProduct.certificate),
      country: variant.country,
      currency: variant.currency,
      unitPrice,
      salePrice,
      effectivePrice,
      discountPercent: variant.discountPercent,
      taxInclusive: liveProduct.tax.taxInclusive,
      taxLabel: liveProduct.tax.label,
      taxRate: liveProduct.tax.rate,
      stockQuantity: variant.stockQuantity,
      isLowStock: variant.isLowStock,
      ...(adjustedFromQuantity && adjustedFromQuantity > effectiveQuantity
        ? { adjustedFromQuantity }
        : {}),
    });
  }

  return { items, clamps };
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeCartSummary(
  items: readonly ResolvedCartItem[],
  country: MarketCountry
): CartSummary {
  const currency = getCurrencyForCountry(country);
  let itemCount = 0;
  let purchasableItemCount = 0;
  let unavailableCount = 0;
  let subtotal = 0;
  let originalSubtotal = 0;

  for (const item of items) {
    itemCount += item.quantity;
    if (item.status !== "available") {
      unavailableCount += 1;
      continue;
    }

    purchasableItemCount += item.quantity;
    subtotal += item.effectivePrice * item.quantity;
    const baseUnit =
      item.unitPrice > item.effectivePrice
        ? item.unitPrice
        : item.effectivePrice;
    originalSubtotal += baseUnit * item.quantity;
  }

  const roundedSubtotal = roundMoney(subtotal);
  const roundedOriginal = roundMoney(originalSubtotal);
  const totalSavings = roundMoney(
    Math.max(0, roundedOriginal - roundedSubtotal)
  );

  return {
    itemCount,
    purchasableItemCount,
    unavailableCount,
    subtotal: roundedSubtotal,
    originalSubtotal: roundedOriginal,
    totalSavings,
    currency,
    country,
  };
}

/**
 * Formats selected variant options for display in Cart Drawer & Cart Page.
 * Always shows every selected option axis for multi-variant products.
 */
export function formatCartVariantLabel(
  item: Pick<ResolvedCartItem, "optionValues" | "variantTitle">
): string | null {
  if (item.optionValues) {
    const pairs = Object.entries(item.optionValues)
      .map(([key, val]) => [key.trim(), val.trim()] as const)
      .filter(([key, val]) => Boolean(key && val));

    if (pairs.length > 0) {
      return pairs.map(([key, val]) => `${key}: ${val}`).join(" · ");
    }
  }

  const trimmedTitle = item.variantTitle?.trim();
  if (trimmedTitle && trimmedTitle.toLowerCase() !== "default") {
    return trimmedTitle;
  }

  return null;
}

function formatCleanTaxRate(rate: number): string {
  return Number.isInteger(rate)
    ? String(rate)
    : rate.toFixed(2).replace(/\.?0+$/, "");
}

/**
 * Formats a concise tax-inclusive summary from backend-resolved cart items
 * without hardcoding country tax rates or duplicating tax calculations.
 */
export function formatCartTaxSummary(
  items: readonly Pick<ResolvedCartItem, "status" | "taxLabel" | "taxRate">[]
): string {
  const available = items.filter((item) => item.status === "available");
  const pool = available.length > 0 ? available : items;

  const labels = Array.from(
    new Set(pool.map((item) => item.taxLabel?.trim()).filter(Boolean))
  );

  if (labels.length === 1) {
    const label = labels[0];
    const rates = Array.from(
      new Set(
        pool
          .map((item) => Number(item.taxRate))
          .filter((rate) => Number.isFinite(rate) && rate > 0)
      )
    );
    if (rates.length === 1 && pool.every((item) => Number(item.taxRate) === rates[0])) {
      return `Inclusive of ${formatCleanTaxRate(rates[0])}% ${label}`;
    }
    return `Inclusive of ${label}`;
  }

  return "Inclusive of taxes";
}
