import type {
  ProductDetail,
  ProductListItem,
  ProductShippingInfo,
  ProductTaxInfo,
  ProductVariantItem,
} from "../types/catalog";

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

export interface DescriptionTextRun {
  text: string;
  bold?: boolean;
}

export type DescriptionBlock =
  | { type: "heading"; text: string }
  | { type: "paragraph"; runs: DescriptionTextRun[] }
  | { type: "list"; items: DescriptionTextRun[][] };

export interface ShippingDimensionsSummary {
  weightLabel: string | null;
  dimensionsLabel: string | null;
  notes: string | null;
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

function parseInlineRuns(text: string): DescriptionTextRun[] {
  const runs: DescriptionTextRun[] = [];
  const boldRegex = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;

  for (const match of text.matchAll(boldRegex)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      runs.push({ text: text.slice(lastIndex, matchIndex) });
    }
    const boldContent = match[1]?.trim();
    if (boldContent) {
      runs.push({ text: boldContent, bold: true });
    }
    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < text.length) {
    runs.push({ text: text.slice(lastIndex) });
  }

  return runs.length > 0 ? runs : [{ text }];
}

/**
 * Safely converts lightweight Markdown (`###`, `**bold**`, `- ` bullets) in
 * admin-authored product descriptions into typed React-renderable blocks without
 * raw HTML injection or external dependencies.
 */
export function parseProductDescriptionBlocks(
  markdown: string | null | undefined
): DescriptionBlock[] {
  if (!markdown || typeof markdown !== "string") {
    return [];
  }

  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: DescriptionBlock[] = [];
  let paragraphLines: string[] = [];
  let listItems: DescriptionTextRun[][] = [];

  const flushParagraph = () => {
    if (paragraphLines.length === 0) {
      return;
    }
    const combined = paragraphLines.join(" ").trim();
    if (combined) {
      const standaloneBold = combined.match(/^\*\*([^*]+)\*\*$/);
      if (standaloneBold?.[1]) {
        blocks.push({ type: "heading", text: standaloneBold[1].trim() });
      } else {
        blocks.push({ type: "paragraph", runs: parseInlineRuns(combined) });
      }
    }
    paragraphLines = [];
  };

  const flushList = () => {
    if (listItems.length === 0) {
      return;
    }
    blocks.push({ type: "list", items: listItems });
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }

    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch?.[1]) {
      flushParagraph();
      flushList();
      blocks.push({ type: "heading", text: headingMatch[1].trim() });
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch?.[1]) {
      flushParagraph();
      listItems.push(parseInlineRuns(bulletMatch[1].trim()));
      continue;
    }

    flushList();
    paragraphLines.push(line);
  }

  flushParagraph();
  flushList();
  return blocks;
}

/**
 * Extracts a clean plain-text excerpt for meta descriptions / JSON-LD fallback.
 */
export function extractPlainTextExcerpt(
  markdown: string | null | undefined,
  maxLength = 160
): string {
  if (!markdown || typeof markdown !== "string") {
    return "";
  }

  const plain = markdown
    .replace(/\r\n/g, "\n")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-*•]\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

  if (plain.length <= maxLength) {
    return plain;
  }

  const truncated = plain.slice(0, maxLength - 1);
  const lastSpace = truncated.lastIndexOf(" ");
  return `${(lastSpace > 40 ? truncated.slice(0, lastSpace) : truncated).trim()}…`;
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
 * Formats optional packaging weight, dimensions, and shipping notes cleanly.
 */
export function formatShippingDimensions(
  shipping: ProductShippingInfo | null | undefined
): ShippingDimensionsSummary {
  if (!shipping) {
    return { weightLabel: null, dimensionsLabel: null, notes: null };
  }

  let weightLabel: string | null = null;
  if (typeof shipping.weightGrams === "number" && shipping.weightGrams > 0) {
    weightLabel =
      shipping.weightGrams >= 1000
        ? `${Number((shipping.weightGrams / 1000).toFixed(2))} kg`
        : `${shipping.weightGrams} g`;
  }

  const dims = [shipping.lengthCm, shipping.widthCm, shipping.heightCm];
  const dimensionsLabel = dims.every(
    (d): d is number => typeof d === "number" && Number.isFinite(d) && d > 0
  )
    ? `${dims.join(" × ")} cm`
    : null;

  const notes = shipping.notes?.trim() || null;

  return { weightLabel, dimensionsLabel, notes };
}

/**
 * Builds an encoded `mailto:` URI pre-filled with the active product & variant context.
 */
export function buildProductInquiryMailto(params: {
  email: string;
  productName: string;
  variantTitle?: string | null;
  sku: string;
  formattedPrice: string;
  productUrl: string;
  isOutOfStock: boolean;
}): string {
  const {
    email,
    productName,
    variantTitle,
    sku,
    formattedPrice,
    productUrl,
    isOutOfStock,
  } = params;

  const normalizedVariant =
    variantTitle && variantTitle.trim().toLowerCase() !== "default"
      ? variantTitle.trim()
      : null;

  const subjectPrefix = isOutOfStock ? "Restock Inquiry" : "Product Inquiry";
  const subject = normalizedVariant
    ? `${subjectPrefix}: ${productName} (${normalizedVariant})`
    : `${subjectPrefix}: ${productName}`;

  const bodyLines = [
    `Hello Japaika Team,`,
    ``,
    isOutOfStock
      ? `I would like to inquire when the following piece may become available again:`
      : `I would like assistance / ordering details for the following piece:`,
    `- Product: ${productName}`,
    ...(normalizedVariant ? [`- Option: ${normalizedVariant}`] : []),
    `- SKU: ${sku}`,
    `- Listed Price: ${formattedPrice}`,
    `- Link: ${productUrl}`,
    ``,
    `Thank you.`,
  ];

  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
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
