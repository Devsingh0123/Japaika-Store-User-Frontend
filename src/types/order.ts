import type { MarketCountry, MarketCurrency } from "../lib/market";

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "processing"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "razorpay";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refund_pending"
  | "refunded";

export interface ShippingConfig {
  country: MarketCountry;
  currency: MarketCurrency;
  flatCharge: string;
  freeShippingThreshold: string | null;
  estimatedDaysMin: number | null;
  estimatedDaysMax: number | null;
  isActive: boolean;
}

export interface ShippingConfigResponse {
  shipping: ShippingConfig;
}

export interface CreateCheckoutOrderItemInput {
  variantId: string;
  quantity: number;
}

export interface CreateCheckoutOrderPayload {
  country: MarketCountry;
  addressId: string;
  couponCode?: string | null;
  customerNotes?: string | null;
  items: CreateCheckoutOrderItemInput[];
}

export interface RazorpayPrefill {
  name: string | null;
  email: string | null;
  contact: string | null;
}

export interface RazorpayCheckoutPayload {
  keyId: string;
  razorpayOrderId: string;
  amountMinor: number;
  currency: MarketCurrency;
  prefill: RazorpayPrefill;
}

export interface OrderPricing {
  subtotalAmount: string;
  discountAmount: string;
  shippingAmount: string;
  taxAmount: string;
  grandTotalAmount: string;
}

export interface OrderCouponSnapshot {
  code: string;
  discountPercentage: string;
  discountAmount: string;
}

export interface OrderShippingAddressSnapshot {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  district: string | null;
  state: string;
  postalCode: string;
  country: MarketCountry;
}

export interface OrderPaymentInfo {
  method: PaymentMethod;
  status: PaymentStatus;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  paidAt: string | null;
  refundAmount: string | null;
  razorpayRefundId: string | null;
  refundedAt: string | null;
}

export interface OrderTrackingInfo {
  courierName: string | null;
  awbNumber: string | null;
  trackingUrl: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
}

export interface OrderCancellationInfo {
  cancelledAt: string | null;
  cancelledBy: string | null;
  reason: string | null;
}

export interface OrderItemDetail {
  id: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  productSlug: string;
  variantTitle: string | null;
  sku: string;
  optionValues: Record<string, string> | null;
  imageUrl: string | null;
  hsnCode: string | null;
  taxLabel: string;
  taxRate: string;
  quantity: number;
  unitPrice: string;
  unitSalePrice: string | null;
  unitEffectivePrice: string;
  lineTotal: string;
  taxAmount: string;
}

export interface OrderInvoiceRef {
  invoiceNumber: string | null;
  issuedAt: string | null;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  invoice?: OrderInvoiceRef | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  country: MarketCountry;
  currency: MarketCurrency;
  pricing: OrderPricing;
  couponCode: string | null;
  couponSnapshot: OrderCouponSnapshot | null;
  shippingAddress: OrderShippingAddressSnapshot | null;
  customerNotes: string | null;
  payment: OrderPaymentInfo;
  tracking: OrderTrackingInfo;
  cancellation: OrderCancellationInfo | null;
  items: OrderItemDetail[];
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CreateCheckoutOrderResponse {
  order: OrderDetail;
  razorpay: RazorpayCheckoutPayload;
}

export interface VerifyPaymentPayload {
  orderNumber: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface OrderDetailResponse {
  order: OrderDetail;
}

export interface OrderSummaryItemPreview {
  productName: string;
  productSlug: string;
  variantTitle: string | null;
  quantity: number;
  imageUrl: string | null;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  invoice?: OrderInvoiceRef | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  country: MarketCountry;
  currency: MarketCurrency;
  grandTotalAmount: string;
  itemCount: number;
  itemsPreview: OrderSummaryItemPreview[];
  tracking: {
    courierName: string | null;
    awbNumber: string | null;
    trackingUrl: string | null;
  };
  createdAt: string | null;
}

export interface OrderListQueryParams {
  page?: number;
  limit?: number;
  status?: OrderStatus;
}

export interface OrderListResponse {
  items: OrderSummary[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface CancelOrderPayload {
  reason?: string | null;
}

