import type { MarketCountry, MarketCurrency } from "../lib/market";

export type CouponDiscountType = "percentage";

export interface PublicCouponItem {
  code: string;
  description: string | null;
  discountType: CouponDiscountType;
  discountPercentage: string;
  minCartSubtotal: string;
  maxDiscount: string | null;
  expiresAt: string | null;
}

export interface PublicCouponsResponse {
  country: MarketCountry;
  currency: MarketCurrency;
  items: PublicCouponItem[];
}

export interface ValidateCouponCartItemInput {
  variantId: string;
  quantity: number;
}

export interface ValidateCouponRequest {
  country: MarketCountry;
  couponCode?: string | null;
  items: ValidateCouponCartItemInput[];
}

export interface ValidatedCartItem {
  variantId: string;
  productId: string | null;
  name: string | null;
  slug: string | null;
  variantTitle: string | null;
  sku: string | null;
  requestedQuantity: number;
  availableStock: number;
  unitPrice: string | null;
  unitSalePrice: string | null;
  unitEffectivePrice: string | null;
  lineTotal: string;
  isAvailable: boolean;
  hasSufficientStock: boolean;
}

export interface AppliedCouponSummary {
  code: string;
  description: string | null;
  discountType: CouponDiscountType;
  discountPercentage: string;
  minCartSubtotal: string;
  maxDiscount: string | null;
  discountAmount: string;
}

export interface ValidatedCartSummary {
  itemCount: number;
  subtotal: string;
  discountAmount: string;
  payableSubtotal: string;
  shippingAmount?: string;
  freeShippingThreshold?: string | null;
  isFreeShipping?: boolean;
  grandTotal?: string;
  hasStockIssues: boolean;
}

export interface ValidateCouponResponse {
  country: MarketCountry;
  currency: MarketCurrency;
  items: ValidatedCartItem[];
  coupon: AppliedCouponSummary | null;
  summary: ValidatedCartSummary;
}

export interface ParsedCouponError {
  code: string;
  message: string;
  currency?: MarketCurrency;
  requiredMinSubtotal?: number;
  currentSubtotal?: number;
  shortfallAmount?: number;
  isDeterministicInvalidation: boolean;
  isNetworkError: boolean;
}
