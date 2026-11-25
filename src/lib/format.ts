import type { MarketCurrency } from "./market";

const currencyFormatters: Record<
  MarketCurrency,
  { whole: Intl.NumberFormat; precise: Intl.NumberFormat; zero: string }
> = {
  INR: {
    whole: new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }),
    precise: new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    zero: "₹0",
  },
  USD: {
    whole: new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }),
    precise: new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
    zero: "$0",
  },
};

/**
 * Format numeric or decimal-string prices from user-backend into the active market currency (`INR` or `USD`).
 */
export function formatPrice(
  value: number | string,
  currency: MarketCurrency = "INR",
  options?: { showDecimals?: boolean }
): string {
  const formatterSet = currencyFormatters[currency] ?? currencyFormatters.INR;
  const numericValue = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numericValue)) {
    return formatterSet.zero;
  }

  const hasFraction = Math.abs(numericValue % 1) > 0.001;
  if (options?.showDecimals || hasFraction) {
    return formatterSet.precise.format(numericValue);
  }

  return formatterSet.whole.format(numericValue);
}

/**
 * Format cart badge count per storefront best practices: exact count up to 99, then "99+".
 */
export function formatBadgeCount(count: number): string {
  if (!Number.isFinite(count) || count <= 0) {
    return "";
  }
  return count > 99 ? "99+" : String(Math.floor(count));
}
