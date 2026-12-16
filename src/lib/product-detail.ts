import type {
  ProductDetail,
  ProductDetailSection,
  ProductListItem,
  ProductTaxInfo,
  ProductVariantItem,
} from "../types/catalog";
import {
  extractPlainTextExcerpt,
  prepareEmbeddedRichTextHtml,
  stripHtmlToPlainText,
} from "./rich-text";

export type OptionValueAvailability = "in_stock" | "out_of_stock" | "unavailable";

export interface VariantPricingSummary {
  priceNum: number;
  saleNum: number | null;
  effectiveNum: number;
  hasSale: boolean;
  savingsAmount: number;
  discountPercent: number;
  taxLabel: string;
}

export interface StockStatusSummary {
  tone: "in_stock" | "low_stock" | "out_of_stock";
  label: string;
  detail: string;
}

export interface RelatedProductsSelection {
  items: ProductListItem[];
  isSameCategoryOnly: boolean;
}

/**
 * Resolves the initial variant for a Product Detail Page from `?variant=<id>`,
 * falling back to `defaultVariantId`, `isDefault`, first in-stock variant, or first variant.
 */
export function resolveInitialVariant(
  product: Pick<ProductDetail, "defaultVariantId" | "variants">,
  requestedVariantId?: string | null
): ProductVariantItem | null {
  const { variants, defaultVariantId } = product;
  if (!variants.length) {
    return null;
  }

  const trimmedRequest = requestedVariantId?.trim();
  if (trimmedRequest) {
    const requested = variants.find((v) => v.id === trimmedRequest);
    if (requested) {
      return requested;
    }
  }

  if (defaultVariantId) {
    const byDefaultId = variants.find((v) => v.id === defaultVariantId);
    if (byDefaultId) {
      return byDefaultId;
    }
  }

  return (
    variants.find((v) => v.isDefault) ??
    variants.find((v) => v.inStock && v.isPurchasable) ??
    variants[0] ??
    null
  );
}

/**
 * Finds the exact variant matching a map of selected option name/value pairs.
 */
export function findVariantByOptions(
  variants: ProductVariantItem[],
  selectedOptions: Record<string, string>
): ProductVariantItem | null {
  const entries = Object.entries(selectedOptions);
  if (entries.length === 0) {
    return null;
  }

  return (
    variants.find((variant) => {
      if (!variant.optionValues) {
        return false;
      }
      return entries.every(
        ([name, value]) => variant.optionValues?.[name] === value
      );
    }) ?? null
  );
}

/**
 * Resolves a target variant when a user changes one option axis (e.g., Weight or Metal).
 * Prefers an exact match with other selected axes, or falls back to the first in-stock
 * (or first available) variant possessing the newly chosen option value so multi-axis
 * combinations never trap the shopper.
 */
export function selectVariantForOptionChange(
  variants: ProductVariantItem[],
  optionNames: string[],
  currentOptions: Record<string, string>,
  changedOption: string,
  nextValue: string
): ProductVariantItem | null {
  const desiredOptions: Record<string, string> = {};
  for (const name of optionNames) {
    const val = name === changedOption ? nextValue : currentOptions[name];
    if (val) {
      desiredOptions[name] = val;
    }
  }

  const exactMatch = findVariantByOptions(variants, desiredOptions);
  if (exactMatch) {
    return exactMatch;
  }

  const matchingValueVariants = variants.filter(
    (v) => v.optionValues?.[changedOption] === nextValue
  );
  if (!matchingValueVariants.length) {
    return null;
  }

  return (
    matchingValueVariants.find((v) => v.inStock && v.isPurchasable) ??
    matchingValueVariants[0]
  );
}

/**
 * Evaluates whether an option value has an in-stock match, an out-of-stock match,
 * or does not exist at all alongside the remaining currently selected options.
 */
export function getOptionValueAvailability(
  variants: ProductVariantItem[],
  selectedOptions: Record<string, string>,
  optionName: string,
  value: string
): OptionValueAvailability {
  const otherSelections = Object.entries(selectedOptions).filter(
    ([key]) => key !== optionName
  );

  const exactMatches = variants.filter((variant) => {
    if (!variant.optionValues || variant.optionValues[optionName] !== value) {
      return false;
    }
    return otherSelections.every(
      ([key, val]) => variant.optionValues?.[key] === val
    );
  });

  if (exactMatches.length > 0) {
    const hasInStock = exactMatches.some((v) => v.inStock && v.isPurchasable);
    return hasInStock ? "in_stock" : "out_of_stock";
  }

  const anyWithOption = variants.filter(
    (v) => v.optionValues?.[optionName] === value
  );
  if (anyWithOption.length === 0) {
    return "unavailable";
  }

  return anyWithOption.some((v) => v.inStock && v.isPurchasable)
    ? "out_of_stock"
    : "unavailable";
}

function formatCleanPercent(rate: number): string {
  return Number.isInteger(rate)
    ? String(rate)
    : rate.toFixed(2).replace(/\.?0+$/, "");
}

/**
 * Derives clean variant pricing metrics, savings amount, and truthful tax-inclusive label
 * directly from backend-provided country tax metadata.
 */
export function getVariantPricingSummary(
  variant: Pick<
    ProductVariantItem,
    "price" | "salePrice" | "effectivePrice" | "discountPercent"
  > & { currency?: ProductVariantItem["currency"] },
  tax: Pick<ProductTaxInfo, "taxInclusive" | "label" | "rate">
): VariantPricingSummary {
  const priceNum = Number(variant.price) || 0;
  const saleNum = variant.salePrice !== null ? Number(variant.salePrice) : null;
  const effectiveNum =
    Number(variant.effectivePrice) || (saleNum ?? priceNum) || 0;
  const hasSale =
    saleNum !== null &&
    Number.isFinite(saleNum) &&
    saleNum < priceNum &&
    variant.discountPercent > 0;
  const savingsAmount = hasSale ? Math.max(0, priceNum - effectiveNum) : 0;

  const rateNum = Number(tax.rate);
  const hasExplicitRate = Number.isFinite(rateNum) && rateNum > 0;
  const resolvedLabel = tax.label?.trim() || "Tax";

  let taxLabel: string;
  if (tax.taxInclusive !== false) {
    taxLabel = hasExplicitRate
      ? `Inclusive of ${formatCleanPercent(rateNum)}% ${resolvedLabel}`
      : `Inclusive of ${resolvedLabel}`;
  } else {
    taxLabel = hasExplicitRate
      ? `Plus ${formatCleanPercent(rateNum)}% ${resolvedLabel}`
      : "Applicable taxes shown at checkout";
  }

  return {
    priceNum,
    saleNum,
    effectiveNum,
    hasSale,
    savingsAmount,
    discountPercent: variant.discountPercent,
    taxLabel,
  };
}

/**
 * Computes factual stock availability status & copy for the selected variant.
 */
export function getStockStatusSummary(
  variant: Pick<
    ProductVariantItem,
    "inStock" | "isLowStock" | "isOutOfStock" | "isPurchasable" | "stockQuantity"
  >
): StockStatusSummary {
  if (
    variant.isOutOfStock ||
    !variant.inStock ||
    !variant.isPurchasable ||
    variant.stockQuantity <= 0
  ) {
    return {
      tone: "out_of_stock",
      label: "Currently Out of Stock",
      detail: "Unavailable right now — contact our team for restock updates.",
    };
  }

  if (variant.isLowStock) {
    return {
      tone: "low_stock",
      label: `Only ${variant.stockQuantity} left in stock`,
      detail: "Limited quantity available.",
    };
  }

  return {
    tone: "in_stock",
    label: "In Stock",
    detail: "Ready for dispatch inquiry.",
  };
}

/**
 * Strips duplicate trailing `| Japaika` brand suffixes from SEO titles before
 * Next.js layout template `%s | Japaika` is applied.
 */
export function stripTrailingBrandTitle(
  rawTitle: string | null | undefined,
  fallback: string
): string {
  const cleaned = rawTitle?.trim().replace(/\s*[|—–-]\s*japaika$/i, "").trim();
  return cleaned || fallback;
}

/**
 * Sanitizes a dynamic product detail section's HTML content, demotes headings
 * to `<h4>`+ (since accordion triggers render as `<h3>`), and wraps tables in
 * a horizontal scroll container for narrow viewports.
 */
export function prepareProductSectionHtml(
  rawHtml: string | null | undefined
): string {
  return prepareEmbeddedRichTextHtml(rawHtml, {
    minHeadingLevel: 4,
    wrapTables: true,
  });
}

/**
 * Builds a clean plain-text excerpt across ordered dynamic product detail
 * sections for SEO meta descriptions and Schema.org JSON-LD fallbacks.
 */
export function extractProductSectionsExcerpt(
  sections: readonly ProductDetailSection[] | null | undefined,
  maxLength = 160
): string {
  if (!sections || sections.length === 0) {
    return "";
  }

  const combined = sections
    .map((section) => stripHtmlToPlainText(section.content))
    .filter(Boolean)
    .join(" ");

  return extractPlainTextExcerpt(combined, maxLength);
}

/**
 * Formats media duration seconds into `m:ss` (e.g. `12.5` -> `"0:13"`).
 */
export function formatMediaDuration(
  seconds: number | null | undefined
): string | null {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }

  const rounded = Math.round(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Selects up to `limit` related products excluding the current item, prioritizing
 * items in the same category and supplementing from fallback active items when needed.
 */
export function selectRelatedProducts(
  currentProductId: string,
  categoryItems: ProductListItem[],
  fallbackItems: ProductListItem[],
  limit = 4
): RelatedProductsSelection {
  const selected: ProductListItem[] = [];
  const seenIds = new Set<string>([currentProductId]);

  for (const item of categoryItems) {
    if (seenIds.has(item.id)) {
      continue;
    }
    seenIds.add(item.id);
    selected.push(item);
    if (selected.length >= limit) {
      return { items: selected, isSameCategoryOnly: true };
    }
  }

  let addedFallback = false;
  for (const item of fallbackItems) {
    if (seenIds.has(item.id)) {
      continue;
    }
    seenIds.add(item.id);
    selected.push(item);
    addedFallback = true;
    if (selected.length >= limit) {
      break;
    }
  }

  return {
    items: selected,
    isSameCategoryOnly: !addedFallback && selected.length > 0,
  };
}
