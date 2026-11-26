import { getCurrencyForCountry, type MarketCountry } from "./market";
import type { ProductDetail, ProductVariantItem } from "../types/catalog";
import type {
  PersistedWishlistStorage,
  ResolvedWishlistItem,
  StoredWishlistEntry,
} from "../types/wishlist";

export const WISHLIST_STORAGE_KEY = "japaika_wishlist_v1";
export const WISHLIST_STORAGE_VERSION = 1 as const;

export function createEmptyWishlistStorage(): PersistedWishlistStorage {
  return {
    version: WISHLIST_STORAGE_VERSION,
    wishlists: {
      IN: [],
      US: [],
    },
  };
}

function sanitizeStoredWishlistEntry(raw: unknown): StoredWishlistEntry | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  const productId =
    typeof candidate.productId === "string" ? candidate.productId.trim() : "";
  const slug =
    typeof candidate.slug === "string"
      ? candidate.slug.trim().toLowerCase()
      : "";
  const variantId =
    typeof candidate.variantId === "string" && candidate.variantId.trim()
      ? candidate.variantId.trim()
      : null;

  if (!productId || !slug) {
    return null;
  }

  const addedAt =
    typeof candidate.addedAt === "string" && candidate.addedAt.trim()
      ? candidate.addedAt.trim()
      : new Date().toISOString();

  return {
    productId,
    slug,
    variantId,
    addedAt,
  };
}

function sanitizeMarketBucket(rawBucket: unknown): StoredWishlistEntry[] {
  if (!Array.isArray(rawBucket)) {
    return [];
  }

  const seenProductIds = new Set<string>();
  const sanitized: StoredWishlistEntry[] = [];

  for (const rawItem of rawBucket) {
    const entry = sanitizeStoredWishlistEntry(rawItem);
    if (!entry || seenProductIds.has(entry.productId)) {
      continue;
    }
    seenProductIds.add(entry.productId);
    sanitized.push(entry);
  }

  return sanitized;
}

/**
 * Safely parses `localStorage["japaika_wishlist_v1"]`, dropping malformed entries,
 * deduplicating by `productId` per market, and falling back cleanly on corruption.
 */
export function parseStoredWishlist(
  raw: string | null
): PersistedWishlistStorage {
  if (!raw || typeof raw !== "string") {
    return createEmptyWishlistStorage();
  }

  try {
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      parsed.version !== WISHLIST_STORAGE_VERSION ||
      !parsed.wishlists ||
      typeof parsed.wishlists !== "object"
    ) {
      return createEmptyWishlistStorage();
    }

    const wishlistsObj = parsed.wishlists as Record<string, unknown>;
    return {
      version: WISHLIST_STORAGE_VERSION,
      wishlists: {
        IN: sanitizeMarketBucket(wishlistsObj.IN),
        US: sanitizeMarketBucket(wishlistsObj.US),
      },
    };
  } catch {
    return createEmptyWishlistStorage();
  }
}

export function serializeStoredWishlist(
  storage: PersistedWishlistStorage
): string {
  return JSON.stringify({
    version: WISHLIST_STORAGE_VERSION,
    wishlists: {
      IN: storage.wishlists.IN,
      US: storage.wishlists.US,
    },
  });
}

export interface ToggleWishlistInput {
  productId: string;
  slug: string;
  variantId?: string | null;
  addedAt?: string;
}

export function toggleStoredWishlistEntry(
  entries: readonly StoredWishlistEntry[],
  incoming: ToggleWishlistInput
): {
  entries: StoredWishlistEntry[];
  action: "added" | "removed";
  removedEntry: StoredWishlistEntry | null;
} {
  const existing = entries.find(
    (entry) => entry.productId === incoming.productId
  );

  if (existing) {
    return {
      entries: entries.filter((entry) => entry.productId !== incoming.productId),
      action: "removed",
      removedEntry: existing,
    };
  }

  const nextEntry: StoredWishlistEntry = {
    productId: incoming.productId,
    slug: incoming.slug.trim().toLowerCase(),
    variantId: incoming.variantId?.trim() || null,
    addedAt: incoming.addedAt ?? new Date().toISOString(),
  };

  return {
    entries: [nextEntry, ...entries],
    action: "added",
    removedEntry: null,
  };
}

export function removeStoredWishlistEntry(
  entries: readonly StoredWishlistEntry[],
  productId: string
): {
  entries: StoredWishlistEntry[];
  removedEntry: StoredWishlistEntry | null;
} {
  const removedEntry =
    entries.find((entry) => entry.productId === productId) ?? null;
  if (!removedEntry) {
    return { entries: [...entries], removedEntry: null };
  }

  return {
    entries: entries.filter((entry) => entry.productId !== productId),
    removedEntry,
  };
}

export function restoreStoredWishlistEntry(
  entries: readonly StoredWishlistEntry[],
  entry: StoredWishlistEntry
): StoredWishlistEntry[] {
  if (entries.some((item) => item.productId === entry.productId)) {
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

function isVariantOutOfStock(variant: ProductVariantItem): boolean {
  return (
    variant.isOutOfStock ||
    !variant.inStock ||
    !variant.isPurchasable ||
    variant.stockQuantity <= 0
  );
}

/**
 * Reconciles minimal `localStorage` wishlist references against live public catalog data.
 * - Simple products & PDP-saved variants resolve to `available` (direct Add to Cart) or `out_of_stock`.
 * - Multi-variant products saved from ProductCard (`variantId === null`) resolve to `select_variant`
 *   so shoppers choose their exact configuration on the PDP before adding to cart.
 * - Removed/404 products resolve to `unavailable`.
 */
export function reconcileWishlistWithCatalog(
  entries: readonly StoredWishlistEntry[],
  productsBySlug: ReadonlyMap<string, ProductDetail | "not_found">,
  country: MarketCountry
): ResolvedWishlistItem[] {
  const currency = getCurrencyForCountry(country);
  const resolved: ResolvedWishlistItem[] = [];

  for (const entry of entries) {
    const liveProduct = productsBySlug.get(entry.slug);

    if (!liveProduct || liveProduct === "not_found") {
      const fallbackName = formatSlugFallbackName(entry.slug);
      resolved.push({
        productId: entry.productId,
        slug: entry.slug,
        variantId: entry.variantId,
        addedAt: entry.addedAt,
        status: "unavailable",
        name: fallbackName,
        categoryName: null,
        imageUrl: null,
        imageAlt: fallbackName,
        hasCertificate: false,
        country,
        currency,
        unitPrice: 0,
        salePrice: null,
        effectivePrice: 0,
        minPrice: 0,
        maxPrice: 0,
        hasPriceRange: false,
        discountPercent: 0,
        variantTitle: null,
        optionValues: null,
        sku: null,
        stockQuantity: 0,
        isLowStock: false,
        product: null,
        resolvedVariant: null,
      });
      continue;
    }

    const primaryImage = getPrimaryProductImage(liveProduct);
    const matchedVariant = entry.variantId
      ? (liveProduct.variants.find((v) => v.id === entry.variantId) ?? null)
      : liveProduct.variants.length === 1
        ? liveProduct.variants[0]
        : null;

    if (matchedVariant) {
      const unitPrice = Number(matchedVariant.price) || 0;
      const salePrice =
        matchedVariant.salePrice !== null
          ? Number(matchedVariant.salePrice)
          : null;
      const effectivePrice =
        Number(matchedVariant.effectivePrice) || (salePrice ?? unitPrice) || 0;
      const outOfStock = isVariantOutOfStock(matchedVariant);

      resolved.push({
        productId: liveProduct.id,
        slug: liveProduct.slug,
        variantId: matchedVariant.id,
        addedAt: entry.addedAt,
        status: outOfStock ? "out_of_stock" : "available",
        name: liveProduct.name,
        categoryName: liveProduct.category.name,
        imageUrl: primaryImage.url,
        imageAlt: primaryImage.alt,
        hasCertificate: Boolean(liveProduct.certificate),
        country: matchedVariant.country,
        currency: matchedVariant.currency,
        unitPrice,
        salePrice,
        effectivePrice,
        minPrice: effectivePrice,
        maxPrice: effectivePrice,
        hasPriceRange: false,
        discountPercent: matchedVariant.discountPercent,
        variantTitle: matchedVariant.title,
        optionValues: matchedVariant.optionValues,
        sku: matchedVariant.sku,
        stockQuantity: matchedVariant.stockQuantity,
        isLowStock: !outOfStock && matchedVariant.isLowStock,
        product: liveProduct,
        resolvedVariant: matchedVariant,
      });
      continue;
    }

    // Multi-variant product saved from a ProductCard (no specific variant chosen yet)
    const minPrice = Number(liveProduct.pricing.minPrice) || 0;
    const maxPrice = Number(liveProduct.pricing.maxPrice) || minPrice;
    const unitPrice = Number(liveProduct.pricing.price) || minPrice;
    const salePrice =
      liveProduct.pricing.salePrice !== null
        ? Number(liveProduct.pricing.salePrice)
        : null;
    const effectivePrice =
      Number(liveProduct.pricing.effectivePrice) || minPrice;
    const isProductOutOfStock =
      liveProduct.availability.isOutOfStock ||
      !liveProduct.availability.inStock ||
      !liveProduct.availability.isPurchasable;

    resolved.push({
      productId: liveProduct.id,
      slug: liveProduct.slug,
      variantId: null,
      addedAt: entry.addedAt,
      status: isProductOutOfStock ? "out_of_stock" : "select_variant",
      name: liveProduct.name,
      categoryName: liveProduct.category.name,
      imageUrl: primaryImage.url,
      imageAlt: primaryImage.alt,
      hasCertificate: Boolean(liveProduct.certificate),
      country: liveProduct.pricing.country,
      currency: liveProduct.pricing.currency,
      unitPrice,
      salePrice,
      effectivePrice,
      minPrice,
      maxPrice,
      hasPriceRange: maxPrice > minPrice,
      discountPercent: liveProduct.pricing.discountPercent,
      variantTitle: null,
      optionValues: null,
      sku: null,
      stockQuantity: liveProduct.availability.totalStock,
      isLowStock: false,
      product: liveProduct,
      resolvedVariant: null,
    });
  }

  return resolved;
}
