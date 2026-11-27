import { isApiClientError } from "./api/axios";
import { formatPrice } from "./format";
import type { MarketCurrency } from "./market";
import type {
  ParsedCouponError,
  PublicCouponItem,
  ValidateCouponCartItemInput,
} from "../types/coupon";

export const COUPON_CODE_MIN_LENGTH = 3;
export const COUPON_CODE_MAX_LENGTH = 32;
export const COUPON_CODE_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]{2,31}$/;
export const MAX_VALIDATE_CART_ITEMS = 50;

const DETERMINISTIC_INVALIDATION_CODES = new Set([
  "COUPON_NOT_FOUND",
  "COUPON_EXPIRED",
  "COUPON_USAGE_LIMIT_REACHED",
  "COUPON_MIN_SUBTOTAL_NOT_MET",
  "VALIDATION_ERROR",
]);

export function normalizeCouponCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidCouponCodeFormat(raw: string): boolean {
  const normalized = normalizeCouponCode(raw);
  return COUPON_CODE_REGEX.test(normalized);
}

/**
 * Validates customer-entered coupon code format before calling `POST /api/v1/coupons/validate`.
 * Mirrors `user-backend/routes/coupon.routes.js`.
 */
export function validateCouponCodeInput(raw: string): string | null {
  const normalized = normalizeCouponCode(raw);
  if (!normalized) {
    return "Please enter a coupon code.";
  }
  if (normalized.length < COUPON_CODE_MIN_LENGTH) {
    return `Coupon code must be at least ${COUPON_CODE_MIN_LENGTH} characters.`;
  }
  if (normalized.length > COUPON_CODE_MAX_LENGTH) {
    return `Coupon code cannot exceed ${COUPON_CODE_MAX_LENGTH} characters.`;
  }
  if (!COUPON_CODE_REGEX.test(normalized)) {
    return "Use letters, numbers, hyphens, or underscores starting with a letter or number.";
  }
  return null;
}

/**
 * Builds a stable, order-independent cache key signature for cart validation items.
 */
export function buildCartValidationSignature(
  items: readonly ValidateCouponCartItemInput[]
): string {
  if (items.length === 0) {
    return "";
  }
  return [...items]
    .sort((a, b) => a.variantId.localeCompare(b.variantId))
    .map((item) => `${item.variantId}:${item.quantity}`)
    .join("|");
}

function parseOptionalNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return undefined;
}

function parseOptionalCurrency(
  value: unknown,
  fallback: MarketCurrency
): MarketCurrency {
  return value === "IN" || value === "INR"
    ? "INR"
    : value === "US" || value === "USD"
      ? "USD"
      : fallback;
}

/**
 * Parses backend coupon errors (`COUPON_NOT_FOUND`, `COUPON_EXPIRED`,
 * `COUPON_USAGE_LIMIT_REACHED`, `COUPON_MIN_SUBTOTAL_NOT_MET`, `VALIDATION_ERROR`,
 * or network errors) into clear, actionable customer messages.
 */
export function parseCouponError(
  error: unknown,
  fallbackCurrency: MarketCurrency = "INR"
): ParsedCouponError {
  if (isApiClientError(error)) {
    const { code, details, isNetworkError } = error;

    if (isNetworkError) {
      return {
        code,
        message:
          "Unable to verify this coupon right now. Please check your connection and try again.",
        isDeterministicInvalidation: false,
        isNetworkError: true,
      };
    }

    switch (code) {
      case "COUPON_NOT_FOUND":
        return {
          code,
          message:
            "This coupon code is invalid or no longer active. Please check the spelling and try again.",
          isDeterministicInvalidation: true,
          isNetworkError: false,
        };

      case "COUPON_EXPIRED":
        return {
          code,
          message: "This coupon has expired and can no longer be applied.",
          isDeterministicInvalidation: true,
          isNetworkError: false,
        };

      case "COUPON_USAGE_LIMIT_REACHED":
        return {
          code,
          message: "This coupon has reached its maximum redemption limit.",
          isDeterministicInvalidation: true,
          isNetworkError: false,
        };

      case "COUPON_MIN_SUBTOTAL_NOT_MET": {
        const firstDetail = details[0];
        const currency = parseOptionalCurrency(
          firstDetail?.currency,
          fallbackCurrency
        );
        const requiredMinSubtotal = parseOptionalNumber(
          firstDetail?.requiredMinSubtotal
        );
        const currentSubtotal = parseOptionalNumber(
          firstDetail?.currentSubtotal
        );
        const shortfallAmount = parseOptionalNumber(
          firstDetail?.shortfallAmount
        );

        let message = error.message;
        if (
          shortfallAmount !== undefined &&
          requiredMinSubtotal !== undefined
        ) {
          message = `Add ${formatPrice(shortfallAmount, currency)} more to meet the ${formatPrice(requiredMinSubtotal, currency)} minimum order for this coupon.`;
        } else if (requiredMinSubtotal !== undefined) {
          message = `Minimum order of ${formatPrice(requiredMinSubtotal, currency)} is required for this coupon.`;
        }

        return {
          code,
          message,
          currency,
          requiredMinSubtotal,
          currentSubtotal,
          shortfallAmount,
          isDeterministicInvalidation: true,
          isNetworkError: false,
        };
      }

      case "VALIDATION_ERROR": {
        const firstDetailMessage =
          typeof details[0]?.message === "string" && details[0].message.trim()
            ? details[0].message.trim()
            : error.message;
        return {
          code,
          message:
            firstDetailMessage ||
            "Please enter a valid coupon code and try again.",
          isDeterministicInvalidation: true,
          isNetworkError: false,
        };
      }

      default:
        return {
          code,
          message:
            error.message ||
            "Unable to apply this coupon right now. Please try again.",
          isDeterministicInvalidation: DETERMINISTIC_INVALIDATION_CODES.has(code),
          isNetworkError: false,
        };
    }
  }

  return {
    code: "UNKNOWN_ERROR",
    message: "Unable to apply this coupon right now. Please try again.",
    isDeterministicInvalidation: false,
    isNetworkError: false,
  };
}

/**
 * Formats a decimal percentage string like `"10.00"` -> `"10%"` or `"12.50"` -> `"12.5%"`.
 */
export function formatDiscountPercentage(value: string | number): string {
  const num = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(num) || num <= 0) {
    return "0%";
  }
  const normalized = Number(num.toFixed(2)).toString();
  return `${normalized}%`;
}

export interface PublicCouponEligibility {
  isEligible: boolean;
  minSubtotal: number;
  shortfall: number;
}

/**
 * Advisory client-side eligibility check for public coupon cards.
 * Backend `POST /api/v1/coupons/validate` remains the authoritative validator.
 */
export function getPublicCouponEligibility(
  coupon: Pick<PublicCouponItem, "minCartSubtotal">,
  currentSubtotal: number
): PublicCouponEligibility {
  const minSubtotal = Math.max(0, Number(coupon.minCartSubtotal) || 0);
  const safeSubtotal = Math.max(0, Number(currentSubtotal) || 0);

  if (minSubtotal <= 0 || safeSubtotal >= minSubtotal) {
    return {
      isEligible: true,
      minSubtotal,
      shortfall: 0,
    };
  }

  const shortfall =
    Math.round((minSubtotal - safeSubtotal + Number.EPSILON) * 100) / 100;

  return {
    isEligible: false,
    minSubtotal,
    shortfall,
  };
}

/**
 * Formats an optional coupon ISO expiry date for clean display.
 */
export function formatCouponExpiry(expiresAt: string | null): string | null {
  if (!expiresAt) {
    return null;
  }

  const parsed = new Date(expiresAt);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  const formatted = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);

  return `Valid until ${formatted}`;
}
