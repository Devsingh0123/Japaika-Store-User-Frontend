import { isApiClientError } from "./api/axios";
import { parseCouponError } from "./coupon-helpers";
import {
  localizePath,
  type MarketCountry,
  type MarketCurrency,
} from "./market";
import type {
  OrderDetail,
  OrderStatus,
  PaymentStatus,
  ShippingConfig,
} from "../types/order";

export interface EstimatedShippingSummary {
  shippingAmount: number;
  isFreeShipping: boolean;
  freeShippingThreshold: number | null;
  freeShippingShortfall: number;
  grandTotal: number;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Computes live shipping estimate & free-shipping progress from `GET /api/v1/checkout/shipping`.
 * Backend `POST /api/v1/checkout/create-order` remains the authoritative total calculator.
 */
export function calculateEstimatedShipping(
  payableSubtotal: number,
  shippingConfig: ShippingConfig | null | undefined
): EstimatedShippingSummary {
  const safePayable = Math.max(0, roundMoney(Number(payableSubtotal) || 0));

  if (!shippingConfig || !shippingConfig.isActive) {
    return {
      shippingAmount: 0,
      isFreeShipping: false,
      freeShippingThreshold: null,
      freeShippingShortfall: 0,
      grandTotal: safePayable,
    };
  }

  const flatCharge = Math.max(0, roundMoney(Number(shippingConfig.flatCharge) || 0));
  const threshold =
    shippingConfig.freeShippingThreshold !== null &&
    shippingConfig.freeShippingThreshold !== undefined
      ? Math.max(0, roundMoney(Number(shippingConfig.freeShippingThreshold) || 0))
      : null;

  const isFreeShipping =
    flatCharge === 0 ||
    (threshold !== null && safePayable > 0 && safePayable >= threshold);

  const shippingAmount = isFreeShipping ? 0 : flatCharge;
  const freeShippingShortfall =
    !isFreeShipping && threshold !== null && threshold > safePayable
      ? roundMoney(threshold - safePayable)
      : 0;

  return {
    shippingAmount,
    isFreeShipping,
    freeShippingThreshold: threshold,
    freeShippingShortfall,
    grandTotal: roundMoney(safePayable + shippingAmount),
  };
}

export function formatDeliveryEstimate(
  minDays: number | null,
  maxDays: number | null
): string | null {
  const hasMin = typeof minDays === "number" && Number.isFinite(minDays) && minDays > 0;
  const hasMax = typeof maxDays === "number" && Number.isFinite(maxDays) && maxDays > 0;

  if (hasMin && hasMax) {
    if (minDays === maxDays) {
      return `Estimated delivery in ${minDays} ${minDays === 1 ? "business day" : "business days"}`;
    }
    const low = Math.min(minDays, maxDays);
    const high = Math.max(minDays, maxDays);
    return `Estimated delivery in ${low}–${high} business days`;
  }

  if (hasMin) {
    return `Estimated delivery in ${minDays}+ business days`;
  }

  if (hasMax) {
    return `Estimated delivery within ${maxDays} business days`;
  }

  return null;
}

export type SemanticBadgeVariant =
  | "default"
  | "secondary"
  | "accent"
  | "success"
  | "warning"
  | "destructive"
  | "outline";

export interface StatusDisplayMeta {
  label: string;
  variant: SemanticBadgeVariant;
}

export function getOrderStatusMeta(status: OrderStatus): StatusDisplayMeta {
  switch (status) {
    case "pending_payment":
      return { label: "Payment Pending", variant: "warning" };
    case "confirmed":
      return { label: "Confirmed", variant: "success" };
    case "processing":
      return { label: "Processing", variant: "accent" };
    case "packed":
      return { label: "Packed", variant: "accent" };
    case "shipped":
      return { label: "Shipped", variant: "default" };
    case "delivered":
      return { label: "Delivered", variant: "success" };
    case "cancelled":
      return { label: "Cancelled", variant: "destructive" };
    default:
      return { label: status, variant: "outline" };
  }
}

export function getPaymentStatusMeta(status: PaymentStatus): StatusDisplayMeta {
  switch (status) {
    case "paid":
      return { label: "Paid", variant: "success" };
    case "pending":
      return { label: "Payment Pending", variant: "warning" };
    case "failed":
      return { label: "Payment Failed", variant: "destructive" };
    case "refund_pending":
      return { label: "Refund Pending", variant: "warning" };
    case "refunded":
      return { label: "Refunded", variant: "secondary" };
    default:
      return { label: status, variant: "outline" };
  }
}

export type OrderTrackingStepKey =
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "delivered";

export type OrderTrackingStepState = "completed" | "current" | "upcoming";

export interface OrderTrackingStep {
  key: OrderTrackingStepKey;
  label: string;
  state: OrderTrackingStepState;
}

const ORDER_TRACKING_STAGES: ReadonlyArray<{
  key: OrderTrackingStepKey;
  label: string;
}> = [
  { key: "confirmed", label: "Order Confirmed" },
  { key: "processing", label: "Processing" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
];

export function getOrderTrackingSteps(
  status: OrderStatus
): OrderTrackingStep[] | null {
  const activeIndex = ORDER_TRACKING_STAGES.findIndex(
    (stage) => stage.key === status
  );

  if (activeIndex === -1) {
    return null;
  }

  return ORDER_TRACKING_STAGES.map((stage, index) => ({
    key: stage.key,
    label: stage.label,
    state:
      index < activeIndex
        ? "completed"
        : index === activeIndex
          ? "current"
          : "upcoming",
  }));
}

export function canRetryOrderPayment(
  order: Pick<OrderDetail, "status" | "paymentStatus">
): boolean {
  return order.status === "pending_payment" && order.paymentStatus !== "paid";
}

export function canCancelOrder(order: Pick<OrderDetail, "status">): boolean {
  return order.status === "pending_payment" || order.status === "confirmed";
}

export function isOrderInvoiceAvailable(order: {
  paymentStatus: PaymentStatus;
  invoice?: { invoiceNumber: string | null } | null;
  payment?: { paidAt: string | null } | null;
}): boolean {
  if (order.invoice?.invoiceNumber) {
    return true;
  }
  if (order.payment?.paidAt) {
    return true;
  }
  return (
    order.paymentStatus === "paid" ||
    order.paymentStatus === "refund_pending" ||
    order.paymentStatus === "refunded"
  );
}

export function sanitizeInvoiceFilename(identifier: string): string {
  const safe = String(identifier || "invoice")
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${safe || "invoice"}.pdf`;
}

export function extractFilenameFromContentDisposition(
  header: string | null | undefined
): string | null {
  if (!header) {
    return null;
  }
  const quotedMatch = header.match(/filename="([^"]+)"/i);
  if (quotedMatch?.[1]?.trim()) {
    return quotedMatch[1].trim();
  }
  const bareMatch = header.match(/filename=([^;\s]+)/i);
  if (bareMatch?.[1]?.trim()) {
    return bareMatch[1].trim();
  }
  return null;
}

export function isSafeExternalTrackingUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== "string") {
    return false;
  }
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function formatOrderDate(isoDate: string | null): string {
  if (!isoDate) {
    return "";
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export interface ParsedCheckoutError {
  code: string;
  message: string;
  requiresCartRefresh: boolean;
  isAuthError: boolean;
  isSuspended: boolean;
  isGatewayError: boolean;
}

const COUPON_ERROR_CODES = new Set([
  "COUPON_NOT_FOUND",
  "COUPON_EXPIRED",
  "COUPON_USAGE_LIMIT_REACHED",
  "COUPON_MIN_SUBTOTAL_NOT_MET",
]);

/**
 * Normalizes backend checkout, payment, and order API errors into clear customer-facing copy.
 */
export function parseCheckoutError(
  error: unknown,
  currency: MarketCurrency = "INR"
): ParsedCheckoutError {
  if (isApiClientError(error)) {
    const { code, status, message, details, isNetworkError } = error;

    if (isNetworkError) {
      return {
        code,
        message:
          "Unable to reach the checkout service. Please check your connection and try again.",
        requiresCartRefresh: false,
        isAuthError: false,
        isSuspended: false,
        isGatewayError: false,
      };
    }

    if (status === 401) {
      return {
        code,
        message: "Your session has expired. Please sign in again to continue checkout.",
        requiresCartRefresh: false,
        isAuthError: true,
        isSuspended: false,
        isGatewayError: false,
      };
    }

    if (status === 403 && code === "ACCOUNT_SUSPENDED") {
      return {
        code,
        message:
          message ||
          "Your account is currently suspended. Please contact customer support for assistance.",
        requiresCartRefresh: false,
        isAuthError: false,
        isSuspended: true,
        isGatewayError: false,
      };
    }

    if (COUPON_ERROR_CODES.has(code)) {
      const couponErr = parseCouponError(error, currency);
      return {
        code,
        message: couponErr.message,
        requiresCartRefresh: false,
        isAuthError: false,
        isSuspended: false,
        isGatewayError: false,
      };
    }

    switch (code) {
      case "INSUFFICIENT_STOCK":
        return {
          code,
          message:
            message ||
            "One or more items in your cart no longer have enough stock. We are refreshing live availability.",
          requiresCartRefresh: true,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };

      case "ITEM_UNAVAILABLE":
        return {
          code,
          message:
            message ||
            "An item in your cart is currently unavailable in this region. Please review your cart.",
          requiresCartRefresh: true,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };

      case "ADDRESS_NOT_FOUND":
        return {
          code,
          message:
            "The selected shipping address was not found. Please select or add another address.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };

      case "ADDRESS_COUNTRY_MISMATCH":
        return {
          code,
          message:
            "Selected shipping address does not match your current shopping region. Please choose a matching address.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };

      case "SHIPPING_UNAVAILABLE":
        return {
          code,
          message:
            message ||
            "Shipping is currently unavailable for this region. Please check back soon.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };

      case "PAYMENT_GATEWAY_ERROR":
      case "PAYMENT_GATEWAY_UNAVAILABLE":
      case "PAYMENT_GATEWAY_UNCONFIGURED":
        return {
          code,
          message:
            "Our payment gateway is temporarily unavailable. Your order was not charged—please try again shortly.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: true,
        };

      case "INVALID_PAYMENT_SIGNATURE":
      case "PAYMENT_ORDER_MISMATCH":
        return {
          code,
          message:
            "We could not verify this payment signature. If you were debited, refresh order status or contact support with your order number.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: true,
        };

      case "ORDER_ALREADY_PAID":
        return {
          code,
          message: "This order has already been paid and confirmed.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };

      case "ORDER_NOT_PAYABLE":
        return {
          code,
          message:
            message || "This order is no longer eligible for payment retry.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };

      case "ORDER_ALREADY_CANCELLED":
        return {
          code,
          message: "This order has already been cancelled.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };

      case "ORDER_CANNOT_BE_CANCELLED":
        return {
          code,
          message:
            message ||
            "This order can no longer be cancelled online because fulfillment has already started.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };

      case "INVOICE_UNAVAILABLE":
        return {
          code,
          message:
            message ||
            "Invoice is available once payment has been completed for this order.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };

      case "VALIDATION_ERROR": {
        const firstMsg =
          typeof details[0]?.message === "string" && details[0].message.trim()
            ? details[0].message.trim()
            : message;
        return {
          code,
          message: firstMsg || "Please review your checkout details and try again.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };
      }

      default:
        return {
          code,
          message:
            message ||
            "Unable to complete this request. Please try again.",
          requiresCartRefresh: false,
          isAuthError: false,
          isSuspended: false,
          isGatewayError: false,
        };
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return {
      code: "CLIENT_ERROR",
      message: error.message.trim(),
      requiresCartRefresh: false,
      isAuthError: false,
      isSuspended: false,
      isGatewayError: true,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: "Something went wrong during checkout. Please try again.",
    requiresCartRefresh: false,
    isAuthError: false,
    isSuspended: false,
    isGatewayError: false,
  };
}

const ORDER_NUMBER_PARAM_PATTERN = /^[A-Za-z0-9_-]{3,64}$/;

/**
 * Builds the localized Thank You route path after payment confirmation.
 */
export function buildThankYouPath(
  country: MarketCountry,
  orderNumber?: string | null
): string {
  const basePath = localizePath("/thank-you", country);
  const trimmed = orderNumber?.trim();
  if (!trimmed) {
    return basePath;
  }
  return `${basePath}?order=${encodeURIComponent(trimmed)}`;
}

/**
 * Validates and normalizes an optional `order` query parameter for the Thank You page.
 */
export function parseThankYouOrderParam(
  rawOrder: string | null | undefined
): string | null {
  const trimmed = rawOrder?.trim();
  if (!trimmed || !ORDER_NUMBER_PARAM_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}
