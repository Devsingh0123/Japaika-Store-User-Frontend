import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "./register-ts.mjs";

const { ApiClientError } = await import("@/lib/api/axios");
const {
  buildThankYouPath,
  calculateEstimatedShipping,
  canCancelOrder,
  canRetryOrderPayment,
  extractFilenameFromContentDisposition,
  formatDeliveryEstimate,
  formatOrderDate,
  getOrderStatusMeta,
  getOrderTrackingSteps,
  getPaymentStatusMeta,
  isOrderInvoiceAvailable,
  isSafeExternalTrackingUrl,
  parseCheckoutError,
  parseThankYouOrderParam,
  sanitizeInvoiceFilename,
} = await import("@/lib/checkout-helpers");

describe("calculateEstimatedShipping", () => {
  it("applies flat charge below free-shipping threshold and waives above threshold", () => {
    const usConfig = {
      country: "US",
      currency: "USD",
      flatCharge: "15.00",
      freeShippingThreshold: "150.00",
      estimatedDaysMin: 7,
      estimatedDaysMax: 14,
      isActive: true,
    };

    const below = calculateEstimatedShipping(100, usConfig);
    assert.deepEqual(below, {
      shippingAmount: 15,
      isFreeShipping: false,
      freeShippingThreshold: 150,
      freeShippingShortfall: 50,
      grandTotal: 115,
    });

    const atThreshold = calculateEstimatedShipping(150, usConfig);
    assert.deepEqual(atThreshold, {
      shippingAmount: 0,
      isFreeShipping: true,
      freeShippingThreshold: 150,
      freeShippingShortfall: 0,
      grandTotal: 150,
    });
  });

  it("handles zero flat charge and inactive/missing shipping config cleanly", () => {
    const freeInConfig = {
      country: "IN",
      currency: "INR",
      flatCharge: "0.00",
      freeShippingThreshold: null,
      estimatedDaysMin: 3,
      estimatedDaysMax: 5,
      isActive: true,
    };

    const res = calculateEstimatedShipping(1798, freeInConfig);
    assert.equal(res.isFreeShipping, true);
    assert.equal(res.shippingAmount, 0);
    assert.equal(res.grandTotal, 1798);

    const inactive = calculateEstimatedShipping(1798, {
      ...freeInConfig,
      isActive: false,
    });
    assert.equal(inactive.isFreeShipping, false);
    assert.equal(inactive.grandTotal, 1798);
  });
});

describe("order display & permission helpers", () => {
  it("formats delivery windows, dates, and status badges accurately", () => {
    assert.equal(
      formatDeliveryEstimate(3, 5),
      "Estimated delivery in 3–5 business days"
    );
    assert.equal(
      formatDeliveryEstimate(1, 1),
      "Estimated delivery in 1 business day"
    );
    assert.equal(formatDeliveryEstimate(null, null), null);
    assert.equal(formatOrderDate("2026-11-27T08:00:00.000Z"), "27 Nov 2026");

    assert.equal(getOrderStatusMeta("pending_payment").variant, "warning");
    assert.equal(getOrderStatusMeta("confirmed").variant, "success");
    assert.equal(getOrderStatusMeta("cancelled").variant, "destructive");
    assert.equal(getPaymentStatusMeta("paid").variant, "success");
    assert.equal(getPaymentStatusMeta("refund_pending").variant, "warning");
  });

  it("enforces retry-payment and pre-shipment cancel rules", () => {
    assert.equal(
      canRetryOrderPayment({ status: "pending_payment", paymentStatus: "pending" }),
      true
    );
    assert.equal(
      canRetryOrderPayment({ status: "pending_payment", paymentStatus: "paid" }),
      false
    );
    assert.equal(
      canRetryOrderPayment({ status: "confirmed", paymentStatus: "paid" }),
      false
    );

    assert.equal(canCancelOrder({ status: "pending_payment" }), true);
    assert.equal(canCancelOrder({ status: "confirmed" }), true);
    assert.equal(canCancelOrder({ status: "processing" }), false);
    assert.equal(canCancelOrder({ status: "shipped" }), false);
    assert.equal(canCancelOrder({ status: "cancelled" }), false);
  });

  it("derives 5-stage order tracking steps and omits non-fulfillment statuses", () => {
    assert.equal(getOrderTrackingSteps("pending_payment"), null);
    assert.equal(getOrderTrackingSteps("cancelled"), null);

    const packedSteps = getOrderTrackingSteps("packed");
    assert.ok(packedSteps);
    assert.deepEqual(
      packedSteps.map((step) => [step.key, step.state]),
      [
        ["confirmed", "completed"],
        ["processing", "completed"],
        ["packed", "current"],
        ["shipped", "upcoming"],
        ["delivered", "upcoming"],
      ]
    );

    const deliveredSteps = getOrderTrackingSteps("delivered");
    assert.ok(deliveredSteps);
    assert.equal(deliveredSteps.length, 5);
    assert.equal(
      deliveredSteps.filter((step) => step.state === "completed").length,
      4
    );
    assert.equal(deliveredSteps[4].state, "current");
  });

  it("validates external tracking URLs safely", () => {
    assert.equal(
      isSafeExternalTrackingUrl("https://track.bluedart.com/12345"),
      true
    );
    assert.equal(isSafeExternalTrackingUrl("http://example.com/track"), true);
    assert.equal(isSafeExternalTrackingUrl("javascript:alert(1)"), false);
    assert.equal(isSafeExternalTrackingUrl("/relative/path"), false);
    assert.equal(isSafeExternalTrackingUrl(null), false);
  });
});

describe("parseCheckoutError", () => {
  it("maps checkout, stock, gateway, auth, and coupon errors cleanly", () => {
    const stockErr = parseCheckoutError(
      new ApiClientError({
        status: 409,
        code: "INSUFFICIENT_STOCK",
        message: "Only 1 left.",
      }),
      "INR"
    );
    assert.equal(stockErr.requiresCartRefresh, true);
    assert.match(stockErr.message, /Only 1 left/);

    const addrMismatch = parseCheckoutError(
      new ApiClientError({
        status: 400,
        code: "ADDRESS_COUNTRY_MISMATCH",
        message: "Mismatch",
      }),
      "USD"
    );
    assert.match(addrMismatch.message, /shopping region/i);

    const gatewayErr = parseCheckoutError(
      new ApiClientError({
        status: 502,
        code: "PAYMENT_GATEWAY_ERROR",
        message: "Gateway timeout",
      }),
      "INR"
    );
    assert.equal(gatewayErr.isGatewayError, true);
    assert.match(gatewayErr.message, /temporarily unavailable/i);

    const authErr = parseCheckoutError(
      new ApiClientError({
        status: 401,
        code: "UNAUTHORIZED",
        message: "Auth required",
      }),
      "INR"
    );
    assert.equal(authErr.isAuthError, true);

    const suspendedErr = parseCheckoutError(
      new ApiClientError({
        status: 403,
        code: "ACCOUNT_SUSPENDED",
        message: "Account suspended",
      }),
      "INR"
    );
    assert.equal(suspendedErr.isSuspended, true);

    const couponErr = parseCheckoutError(
      new ApiClientError({
        status: 400,
        code: "COUPON_MIN_SUBTOTAL_NOT_MET",
        message: "Min subtotal",
        details: [
          {
            field: "couponCode",
            currency: "INR",
            requiredMinSubtotal: "1000.00",
            currentSubtotal: "899.00",
            shortfallAmount: "101.00",
          },
        ],
      }),
      "INR"
    );
    assert.match(couponErr.message, /101/);

    const invoiceUnavailableErr = parseCheckoutError(
      new ApiClientError({
        status: 409,
        code: "INVOICE_UNAVAILABLE",
        message: "Invoice unavailable for unpaid order.",
      }),
      "INR"
    );
    assert.equal(invoiceUnavailableErr.code, "INVOICE_UNAVAILABLE");
    assert.match(invoiceUnavailableErr.message, /unpaid|payment/i);
  });
});

describe("invoice helpers", () => {
  it("determines invoice eligibility matching backend rules", () => {
    assert.equal(
      isOrderInvoiceAvailable({ paymentStatus: "pending" }),
      false
    );
    assert.equal(
      isOrderInvoiceAvailable({ paymentStatus: "failed" }),
      false
    );
    assert.equal(
      isOrderInvoiceAvailable({ paymentStatus: "paid" }),
      true
    );
    assert.equal(
      isOrderInvoiceAvailable({ paymentStatus: "refund_pending" }),
      true
    );
    assert.equal(
      isOrderInvoiceAvailable({ paymentStatus: "refunded" }),
      true
    );
    assert.equal(
      isOrderInvoiceAvailable({
        paymentStatus: "pending",
        invoice: { invoiceNumber: "JPK/26-27/00001" },
      }),
      true
    );
  });

  it("formats PDF filenames cleanly", () => {
    assert.equal(sanitizeInvoiceFilename("JPK/26-27/00001"), "JPK-26-27-00001.pdf");
    assert.equal(
      extractFilenameFromContentDisposition(
        'attachment; filename="JPK-26-27-00001.pdf"'
      ),
      "JPK-26-27-00001.pdf"
    );
    assert.equal(
      extractFilenameFromContentDisposition("inline; filename=invoice-1.pdf"),
      "invoice-1.pdf"
    );
    assert.equal(extractFilenameFromContentDisposition(null), null);
  });

  it("builds and validates Thank You route paths and order parameters cleanly", () => {
    assert.equal(
      buildThankYouPath("IN", "JPK-2026-0001"),
      "/in/thank-you?order=JPK-2026-0001"
    );
    assert.equal(buildThankYouPath("US", null), "/us/thank-you");

    assert.equal(parseThankYouOrderParam("  JPK-2026-0001  "), "JPK-2026-0001");
    assert.equal(parseThankYouOrderParam("bad/<script>"), null);
    assert.equal(parseThankYouOrderParam(""), null);
    assert.equal(parseThankYouOrderParam(undefined), null);
  });
});
