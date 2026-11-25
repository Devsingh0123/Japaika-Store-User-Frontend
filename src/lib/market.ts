export type MarketCountry = "IN" | "US";
export type MarketCurrency = "INR" | "USD";
export type MarketSegment = "in" | "us";

export const DEFAULT_COUNTRY: MarketCountry = "US";
export const COUNTRY_COOKIE_NAME = "japaika_country";
export const COUNTRY_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export interface MarketConfig {
  country: MarketCountry;
  segment: MarketSegment;
  currency: MarketCurrency;
  label: string;
  shortLabel: string;
  locale: string;
  ogLocale: string;
  symbol: string;
}

export const MARKETS: Record<MarketCountry, MarketConfig> = {
  IN: {
    country: "IN",
    segment: "in",
    currency: "INR",
    label: "India",
    shortLabel: "IN · ₹",
    locale: "en-IN",
    ogLocale: "en_IN",
    symbol: "₹",
  },
  US: {
    country: "US",
    segment: "us",
    currency: "USD",
    label: "United States",
    shortLabel: "US · $",
    locale: "en-US",
    ogLocale: "en_US",
    symbol: "$",
  },
};

export const MARKET_LIST: readonly MarketConfig[] = [MARKETS.US, MARKETS.IN];

/**
 * Strictly parses a URL path segment (`"in"` | `"us"`).
 * Returns `null` for unsupported values so invalid routes can 404 cleanly.
 */
export function parseCountryParam(
  raw: string | null | undefined
): MarketCountry | null {
  if (!raw || typeof raw !== "string") {
    return null;
  }
  const normalized = raw.trim().toUpperCase();
  if (normalized === "IN" || normalized === "US") {
    return normalized;
  }
  return null;
}

/**
 * Resolves a preference value (e.g., cookie) to a supported country, defaulting to United States (`US`).
 */
export function resolveMarketCountry(
  raw: string | null | undefined
): MarketCountry {
  return parseCountryParam(raw) ?? DEFAULT_COUNTRY;
}

export function getCountrySegment(country: MarketCountry): MarketSegment {
  return MARKETS[country].segment;
}

export function getMarketConfig(country: MarketCountry): MarketConfig {
  return MARKETS[country];
}

export function getCurrencyForCountry(country: MarketCountry): MarketCurrency {
  return MARKETS[country].currency;
}

/**
 * Strips a leading `/in` or `/us` segment from a pathname, returning `"/"` for market roots.
 */
export function stripCountryPrefix(pathname: string): string {
  const match = /^\/(?:in|us)(?=\/|$)(.*)$/i.exec(pathname);
  if (!match) {
    return pathname || "/";
  }
  const rest = match[1];
  return rest ? rest : "/";
}

/**
 * Prefixes an internal storefront path with `/in` or `/us`, replacing any existing market prefix.
 * External URLs, `mailto:`, and bare `#hash` anchors are returned unchanged.
 */
export function localizePath(path: string, country: MarketCountry): string {
  const segment = getCountrySegment(country);
  if (!path || path === "/") {
    return `/${segment}`;
  }

  if (
    path.startsWith("#") ||
    path.startsWith("mailto:") ||
    path.startsWith("http://") ||
    path.startsWith("https://")
  ) {
    return path;
  }

  if (!path.startsWith("/")) {
    return path;
  }

  if (path.startsWith("/#")) {
    return `/${segment}${path.slice(1)}`;
  }

  const stripped = stripCountryPrefix(path);
  if (stripped === "/") {
    return `/${segment}`;
  }
  if (stripped.startsWith("?") || stripped.startsWith("#")) {
    return `/${segment}${stripped}`;
  }
  return `/${segment}${stripped}`;
}

export interface MarketPricingCopy {
  announcement: string;
  standardTitle: string;
  standardDetail: string;
  standardManifestoPhrase: string;
  catalogSubtitle: string;
  footerTrustItem: string;
  marqueePricingItem: string;
}

export function getMarketPricingCopy(country: MarketCountry): MarketPricingCopy {
  if (country === "US") {
    return {
      announcement:
        "Curated Gemstones, Rudraksha & Spiritual Essentials — Transparent USD Pricing",
      standardTitle: "Transparent USD Pricing",
      standardDetail:
        "All prices are shown clearly in USD alongside live stock availability for every item.",
      standardManifestoPhrase: "transparent USD pricing",
      catalogSubtitle:
        "Explore Japaika's curated collection of gemstones, Rudraksha, bracelets, and sacred spiritual essentials—priced transparently in USD.",
      footerTrustItem: "Transparent USD Pricing",
      marqueePricingItem: "Transparent USD Pricing",
    };
  }

  return {
    announcement:
      "Curated Gemstones, Rudraksha & Spiritual Essentials — Transparent GST-Inclusive Pricing",
    standardTitle: "Transparent GST-Inclusive Pricing",
    standardDetail:
      "All prices are shown clearly in INR inclusive of GST, alongside live stock availability for every item.",
    standardManifestoPhrase: "transparent GST-inclusive pricing",
    catalogSubtitle:
      "Explore Japaika's curated collection of gemstones, Rudraksha, bracelets, and sacred spiritual essentials—priced transparently inclusive of GST.",
    footerTrustItem: "Transparent GST-Inclusive Pricing",
    marqueePricingItem: "Transparent GST Pricing",
  };
}
