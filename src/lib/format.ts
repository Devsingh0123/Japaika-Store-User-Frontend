const inrCurrencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrPreciseFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format numeric or decimal-string prices from user-backend into Indian Rupees (INR).
 */
export function formatInr(
  value: number | string,
  options?: { showDecimals?: boolean }
): string {
  const numericValue = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numericValue)) {
    return "₹0";
  }

  const hasFraction = Math.abs(numericValue % 1) > 0.001;
  if (options?.showDecimals || hasFraction) {
    return inrPreciseFormatter.format(numericValue);
  }

  return inrCurrencyFormatter.format(numericValue);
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
