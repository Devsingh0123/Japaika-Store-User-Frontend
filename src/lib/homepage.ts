import type { ProductListItem } from "../types/catalog";
import {
  DEFAULT_COUNTRY,
  getMarketPricingCopy,
  type MarketCountry,
} from "./market";

export interface SafeCtaHref {
  href: string;
  isExternal: boolean;
}

export interface ProductCardViewModel {
  isOutOfStock: boolean;
  hasSale: boolean;
  hasPriceRange: boolean;
  imageUrl: string | null;
  imageAlt: string;
  showCertificateBadge: boolean;
  showBestSellerBadge: boolean;
  statusNote: string;
  actionLabel: string;
}

export function getProductCardViewModel(
  product: ProductListItem
): ProductCardViewModel {
  const isOutOfStock =
    product.availability.isOutOfStock || !product.availability.isPurchasable;
  const hasSale =
    product.pricing.salePrice !== null &&
    Number(product.pricing.salePrice) < Number(product.pricing.price) &&
    product.pricing.discountPercent > 0;
  const hasPriceRange =
    product.productType === "variant" &&
    Number(product.pricing.minPrice) < Number(product.pricing.maxPrice);

  const rawImageUrl =
    product.primaryMedia?.mediaType === "video"
      ? product.primaryMedia.thumbnailUrl
      : product.primaryMedia?.mediaUrl;
  const imageUrl = rawImageUrl?.trim() ? rawImageUrl.trim() : null;
  const imageAlt = product.primaryMedia?.altText?.trim() || product.name;
  const showCertificateBadge = product.hasCertificate && !isOutOfStock;
  const showBestSellerBadge =
    Boolean(product.isBestSeller) && !isOutOfStock && !hasSale;

  const taxLabel = product.pricing.taxLabel?.trim() || "taxes";
  const statusNote = isOutOfStock
    ? "Currently unavailable"
    : product.pricing.taxInclusive
      ? `Inclusive of ${taxLabel}`
      : "Ready to dispatch";

  const actionLabel = isOutOfStock
    ? "View Details"
    : product.productType === "variant"
      ? "Select Option"
      : "Explore Piece";

  return {
    isOutOfStock,
    hasSale,
    hasPriceRange,
    imageUrl,
    imageAlt,
    showCertificateBadge,
    showBestSellerBadge,
    statusNote,
    actionLabel,
  };
}

/**
 * Validates CTA URLs from dynamic banners so only safe relative storefront paths
 * (`/...`, excluding protocol-relative `//`) or explicit `http(s)://` URLs are rendered.
 */
export function resolveSafeCtaHref(
  url: string | null | undefined
): SafeCtaHref | null {
  if (!url || typeof url !== "string") {
    return null;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return null;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return { href: trimmed, isExternal: false };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { href: trimmed, isExternal: true };
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Checks whether an image source is eligible for Next.js Image Optimization
 * per `next.config.ts` (`/` local assets or `https://res.cloudinary.com/...`).
 * Non-Cloudinary external URLs safely fall back to `unoptimized`.
 */
export function isNextOptimizedImageUrl(
  url: string | null | undefined
): boolean {
  if (!url || typeof url !== "string") {
    return false;
  }

  const trimmed = url.trim();
  if (!trimmed) {
    return false;
  }

  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" && parsed.hostname === "res.cloudinary.com"
    );
  } catch {
    return false;
  }
}

const BASE_MARQUEE_MESSAGES = [
  "Japaika Atelier",
  "Curated Gemstones",
  "Rudraksha & Malas",
  "Sacred Bracelets",
  "Traditional Yantras",
  "Spiritual Essentials",
  "Ritual Craft & Heritage",
] as const;

/**
 * Builds factual, BR-09-compliant marquee phrases combining core Japaika
 * collection pillars with any distinct live storefront categories.
 */
export function buildMarqueeItems(
  categoryNames: string[] = [],
  country: MarketCountry = DEFAULT_COUNTRY
): string[] {
  const items: string[] = [
    ...BASE_MARQUEE_MESSAGES,
    getMarketPricingCopy(country).marqueePricingItem,
  ];

  for (const rawName of categoryNames) {
    if (typeof rawName !== "string") {
      continue;
    }
    const trimmed = rawName.trim();
    if (!trimmed) {
      continue;
    }
    const normalized = trimmed.toLowerCase();
    const alreadyCovered = items.some((existing) =>
      existing.toLowerCase().includes(normalized)
    );
    if (!alreadyCovered) {
      items.push(trimmed);
    }
  }

  return items;
}
