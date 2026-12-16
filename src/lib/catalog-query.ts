import type {
  CategoryItem,
  ProductSortOption,
  ProductsQueryParams,
  ProductType,
} from "../types/catalog";
import { formatPrice } from "./format";
import {
  DEFAULT_COUNTRY,
  getCurrencyForCountry,
  type MarketCountry,
} from "./market";

export const CATALOG_PAGE_SIZE = 12;

export type RawSearchParams = Record<string, string | string[] | undefined>;

export interface CatalogQueryState {
  page: number;
  q?: string;
  category?: string;
  productType?: ProductType;
  featured?: true;
  bestSeller?: true;
  inStock?: true;
  onSale?: true;
  minPrice?: number;
  maxPrice?: number;
  sort: ProductSortOption;
}

export interface PricePreset {
  id: string;
  label: string;
  minPrice?: number;
  maxPrice?: number;
}

export interface ActiveFilterChip {
  key: string;
  label: string;
  removeHref: string;
}

export const CATALOG_SORT_OPTIONS: readonly {
  value: ProductSortOption;
  label: string;
}[] = [
  { value: "newest", label: "Newest Arrivals" },
  { value: "best_seller", label: "Best Sellers" },
  { value: "featured", label: "Featured" },
  { value: "rating", label: "Highest Rated" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "name_asc", label: "Name: A to Z" },
] as const;

const PRICE_PRESETS_BY_COUNTRY: Record<MarketCountry, readonly PricePreset[]> =
  {
    IN: [
      { id: "under-1000", label: "Under ₹1,000", maxPrice: 1000 },
      { id: "1000-5000", label: "₹1,000 – ₹5,000", minPrice: 1000, maxPrice: 5000 },
      {
        id: "5000-15000",
        label: "₹5,000 – ₹15,000",
        minPrice: 5000,
        maxPrice: 15000,
      },
      { id: "15000-plus", label: "₹15,000+", minPrice: 15000 },
    ],
    US: [
      { id: "under-25", label: "Under $25", maxPrice: 25 },
      { id: "25-75", label: "$25 – $75", minPrice: 25, maxPrice: 75 },
      { id: "75-200", label: "$75 – $200", minPrice: 75, maxPrice: 200 },
      { id: "200-plus", label: "$200+", minPrice: 200 },
    ],
  };

export function getPricePresets(
  country: MarketCountry = DEFAULT_COUNTRY
): readonly PricePreset[] {
  return (
    PRICE_PRESETS_BY_COUNTRY[country] ??
    PRICE_PRESETS_BY_COUNTRY[DEFAULT_COUNTRY]
  );
}

const VALID_SORT_VALUES = new Set<ProductSortOption>([
  "newest",
  "featured",
  "best_seller",
  "rating",
  "price_asc",
  "price_desc",
  "name_asc",
]);

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

function readFirstParam(
  raw: string | string[] | undefined
): string | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function parsePositivePage(raw: string | undefined): number {
  if (!raw || !/^\d+$/.test(raw)) {
    return 1;
  }
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : 1;
}

export function parsePriceInput(raw: string | undefined): number | undefined {
  if (!raw) {
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return undefined;
  }
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return undefined;
  }
  return parsed;
}

function normalizePriceBounds(
  minPrice: number | undefined,
  maxPrice: number | undefined
): { minPrice?: number; maxPrice?: number } {
  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    return { minPrice: maxPrice, maxPrice: minPrice };
  }
  return { minPrice, maxPrice };
}

function findCategoryDisplayName(
  slug: string,
  categories: CategoryItem[]
): string {
  const normalized = slug.toLowerCase();
  for (const cat of categories) {
    if (cat.slug.toLowerCase() === normalized) {
      return cat.name;
    }
    for (const sub of cat.subcategories) {
      if (sub.slug.toLowerCase() === normalized) {
        return sub.name;
      }
    }
  }
  return slug;
}

export function parseCatalogSearchParams(
  raw: RawSearchParams,
  options?: { lockedCategorySlug?: string }
): CatalogQueryState {
  const lockedSlug = options?.lockedCategorySlug?.trim().toLowerCase();

  const rawQuery = readFirstParam(raw.q) ?? readFirstParam(raw.search);
  const q = rawQuery ? rawQuery.slice(0, 120) : undefined;

  let category: string | undefined = lockedSlug || undefined;
  if (!category) {
    const rawCat = readFirstParam(raw.category);
    if (rawCat && rawCat.length <= 150 && SLUG_REGEX.test(rawCat)) {
      category = rawCat.toLowerCase();
    }
  }

  const rawType = readFirstParam(raw.productType);
  const productType: ProductType | undefined =
    rawType === "simple" || rawType === "variant" ? rawType : undefined;

  const featured = readFirstParam(raw.featured) === "true" ? true : undefined;
  const bestSeller =
    readFirstParam(raw.bestSeller) === "true" ? true : undefined;
  const inStock = readFirstParam(raw.inStock) === "true" ? true : undefined;
  const onSale = readFirstParam(raw.onSale) === "true" ? true : undefined;

  const { minPrice, maxPrice } = normalizePriceBounds(
    parsePriceInput(readFirstParam(raw.minPrice)),
    parsePriceInput(readFirstParam(raw.maxPrice))
  );

  const rawSort = readFirstParam(raw.sort) as ProductSortOption | undefined;
  const sort: ProductSortOption =
    rawSort && VALID_SORT_VALUES.has(rawSort) ? rawSort : "newest";

  const page = parsePositivePage(readFirstParam(raw.page));

  return {
    page,
    ...(q ? { q } : {}),
    ...(category ? { category } : {}),
    ...(productType ? { productType } : {}),
    ...(featured ? { featured: true } : {}),
    ...(bestSeller ? { bestSeller: true } : {}),
    ...(inStock ? { inStock: true } : {}),
    ...(onSale ? { onSale: true } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    sort,
  };
}

export function toProductsApiParams(
  state: CatalogQueryState,
  limit = CATALOG_PAGE_SIZE,
  country: MarketCountry = DEFAULT_COUNTRY
): ProductsQueryParams {
  return {
    country,
    page: state.page,
    limit,
    q: state.q,
    category: state.category,
    productType: state.productType,
    featured: state.featured,
    bestSeller: state.bestSeller,
    inStock: state.inStock,
    onSale: state.onSale,
    minPrice: state.minPrice,
    maxPrice: state.maxPrice,
    sort: state.sort,
  };
}

export function buildCatalogHref(
  basePath: string,
  state: CatalogQueryState,
  patch: Partial<CatalogQueryState> = {},
  options?: { lockedCategorySlug?: string }
): string {
  const patchKeys = Object.keys(patch);
  const resetPage =
    patchKeys.some((key) => key !== "page") && !("page" in patch);

  const next: CatalogQueryState = {
    ...state,
    ...patch,
    page: resetPage ? 1 : (patch.page ?? state.page),
  };

  if (options?.lockedCategorySlug) {
    next.category = options.lockedCategorySlug.trim().toLowerCase();
  }

  const normalizedPrices = normalizePriceBounds(next.minPrice, next.maxPrice);
  next.minPrice = normalizedPrices.minPrice;
  next.maxPrice = normalizedPrices.maxPrice;

  const params = new URLSearchParams();

  if (next.q?.trim()) {
    params.set("q", next.q.trim().slice(0, 120));
  }
  if (
    next.category &&
    next.category !== options?.lockedCategorySlug?.trim().toLowerCase()
  ) {
    params.set("category", next.category);
  }
  if (next.productType) {
    params.set("productType", next.productType);
  }
  if (next.featured) {
    params.set("featured", "true");
  }
  if (next.bestSeller) {
    params.set("bestSeller", "true");
  }
  if (next.inStock) {
    params.set("inStock", "true");
  }
  if (next.onSale) {
    params.set("onSale", "true");
  }
  if (next.minPrice !== undefined) {
    params.set("minPrice", String(next.minPrice));
  }
  if (next.maxPrice !== undefined) {
    params.set("maxPrice", String(next.maxPrice));
  }
  if (next.sort && next.sort !== "newest") {
    params.set("sort", next.sort);
  }
  if (next.page > 1) {
    params.set("page", String(next.page));
  }

  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function countActiveFilters(
  state: CatalogQueryState,
  options?: { lockedCategorySlug?: string; excludeSearch?: boolean }
): number {
  let count = 0;
  const lockedSlug = options?.lockedCategorySlug?.trim().toLowerCase();

  if (state.q && !options?.excludeSearch) count += 1;
  if (state.category && state.category !== lockedSlug) count += 1;
  if (state.inStock) count += 1;
  if (state.onSale) count += 1;
  if (state.featured) count += 1;
  if (state.bestSeller) count += 1;
  if (state.productType) count += 1;
  if (state.minPrice !== undefined || state.maxPrice !== undefined) count += 1;

  return count;
}

export function hasNonPaginationFilters(
  state: CatalogQueryState,
  options?: { lockedCategorySlug?: string }
): boolean {
  return (
    countActiveFilters(state, {
      lockedCategorySlug: options?.lockedCategorySlug,
      excludeSearch: false,
    }) > 0 || state.sort !== "newest"
  );
}

export function getActiveFilterChips(
  state: CatalogQueryState,
  categories: CategoryItem[],
  options: {
    basePath: string;
    lockedCategorySlug?: string;
    excludeSearch?: boolean;
    country?: MarketCountry;
  }
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];
  const lockedSlug = options.lockedCategorySlug?.trim().toLowerCase();
  const buildOpts = { lockedCategorySlug: lockedSlug };
  const currency = getCurrencyForCountry(options.country ?? DEFAULT_COUNTRY);

  if (state.q && !options.excludeSearch) {
    chips.push({
      key: "q",
      label: `Search: "${state.q}"`,
      removeHref: buildCatalogHref(
        options.basePath,
        state,
        { q: undefined },
        buildOpts
      ),
    });
  }

  if (state.category && state.category !== lockedSlug) {
    chips.push({
      key: "category",
      label: `Category: ${findCategoryDisplayName(state.category, categories)}`,
      removeHref: buildCatalogHref(
        options.basePath,
        state,
        { category: undefined },
        buildOpts
      ),
    });
  }

  if (state.minPrice !== undefined || state.maxPrice !== undefined) {
    let priceLabel = "";
    if (state.minPrice !== undefined && state.maxPrice !== undefined) {
      priceLabel = `${formatPrice(state.minPrice, currency)} – ${formatPrice(state.maxPrice, currency)}`;
    } else if (state.maxPrice !== undefined) {
      priceLabel = `Under ${formatPrice(state.maxPrice, currency)}`;
    } else if (state.minPrice !== undefined) {
      priceLabel = `${formatPrice(state.minPrice, currency)}+`;
    }

    chips.push({
      key: "price",
      label: priceLabel,
      removeHref: buildCatalogHref(
        options.basePath,
        state,
        { minPrice: undefined, maxPrice: undefined },
        buildOpts
      ),
    });
  }

  if (state.inStock) {
    chips.push({
      key: "inStock",
      label: "In Stock Only",
      removeHref: buildCatalogHref(
        options.basePath,
        state,
        { inStock: undefined },
        buildOpts
      ),
    });
  }

  if (state.onSale) {
    chips.push({
      key: "onSale",
      label: "On Sale",
      removeHref: buildCatalogHref(
        options.basePath,
        state,
        { onSale: undefined },
        buildOpts
      ),
    });
  }

  if (state.featured) {
    chips.push({
      key: "featured",
      label: "Featured",
      removeHref: buildCatalogHref(
        options.basePath,
        state,
        { featured: undefined },
        buildOpts
      ),
    });
  }

  if (state.bestSeller) {
    chips.push({
      key: "bestSeller",
      label: "Best Sellers",
      removeHref: buildCatalogHref(
        options.basePath,
        state,
        { bestSeller: undefined },
        buildOpts
      ),
    });
  }

  if (state.productType) {
    chips.push({
      key: "productType",
      label:
        state.productType === "variant"
          ? "Format: Multi-Option"
          : "Format: Single Piece",
      removeHref: buildCatalogHref(
        options.basePath,
        state,
        { productType: undefined },
        buildOpts
      ),
    });
  }

  return chips;
}

export function getPaginationWindow(
  currentPage: number,
  totalPages: number
): Array<number | "ellipsis"> {
  if (totalPages <= 1) {
    return [];
  }

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: Array<number | "ellipsis"> = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    pages.push("ellipsis");
  }

  for (let p = windowStart; p <= windowEnd; p += 1) {
    pages.push(p);
  }

  if (windowEnd < totalPages - 1) {
    pages.push("ellipsis");
  }

  pages.push(totalPages);
  return pages;
}

export interface CategoryBannerImages {
  desktopImageUrl: string | null;
  mobileImageUrl: string | null;
  hasDesktopImage: boolean;
  hasMobileImage: boolean;
  hasAnyImage: boolean;
  ogImageUrl: string | null;
}

/**
 * Resolves dual-image category fields (`desktopImageUrl` 4:1, `mobileImageUrl` 1:1)
 * per viewport without cross-stretching mismatched aspect ratios.
 */
export function resolveCategoryBannerImages(
  category: Pick<CategoryItem, "desktopImageUrl" | "mobileImageUrl">
): CategoryBannerImages {
  const desktopImageUrl = category.desktopImageUrl?.trim() || null;
  const mobileImageUrl = category.mobileImageUrl?.trim() || null;
  const hasDesktopImage = Boolean(desktopImageUrl);
  const hasMobileImage = Boolean(mobileImageUrl);

  return {
    desktopImageUrl,
    mobileImageUrl,
    hasDesktopImage,
    hasMobileImage,
    hasAnyImage: hasDesktopImage || hasMobileImage,
    ogImageUrl: desktopImageUrl ?? mobileImageUrl,
  };
}
