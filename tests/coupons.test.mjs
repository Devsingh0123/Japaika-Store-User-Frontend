import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "./register-ts.mjs";

const { ApiClientError } = await import("@/lib/api/axios");
const {
  buildCartValidationSignature,
  formatCouponExpiry,
  formatDiscountPercentage,
  getPublicCouponEligibility,
  isValidCouponCodeFormat,
  normalizeCouponCode,
  parseCouponError,
  validateCouponCodeInput,
} = await import("@/lib/coupon-helpers");
const {
  CART_STORAGE_VERSION,
  parseStoredCart,
  serializeStoredCart,
} = await import("@/lib/cart");
const { makeStore } = await import("@/store");
const {
  addCartEntry,
  clearAppliedCoupon,
  clearMarketCart,
  dismissCouponNotice,
  hydrateCart,
  removeCartEntry,
  setAppliedCoupon,
  updateCartEntryQuantity,
} = await import("@/store/slices/cart.slice");

describe("coupon-helpers", () => {
  it("normalizes and validates coupon code formats matching backend rules", () => {
    assert.equal(normalizeCouponCode("  festive10  "), "FESTIVE10");
    assert.equal(isValidCouponCodeFormat("VIP_20-OFF"), true);
    assert.equal(isValidCouponCodeFormat("ab"), false);
    assert.equal(isValidCouponCodeFormat("-INVALID"), false);
    assert.equal(isValidCouponCodeFormat("BAD CODE"), false);

    assert.equal(validateCouponCodeInput("   "), "Please enter a coupon code.");
    assert.match(validateCouponCodeInput("AB"), /at least 3 characters/i);
    assert.match(validateCouponCodeInput("A".repeat(33)), /exceed 32 characters/i);
    assert.match(validateCouponCodeInput("_START"), /starting with a letter or number/i);
    assert.equal(validateCouponCodeInput("FESTIVE10"), null);
  });

  it("builds order-independent cart validation signatures", () => {
    const sigA = buildCartValidationSignature([
      { variantId: "v-2", quantity: 1 },
      { variantId: "v-1", quantity: 3 },
    ]);
    const sigB = buildCartValidationSignature([
      { variantId: "v-1", quantity: 3 },
      { variantId: "v-2", quantity: 1 },
    ]);
    assert.equal(sigA, "v-1:3|v-2:1");
    assert.equal(sigA, sigB);
    assert.equal(buildCartValidationSignature([]), "");
  });

  it("parses all backend coupon error codes into customer-friendly messages", () => {
    const notFound = parseCouponError(
      new ApiClientError({
        status: 404,
        code: "COUPON_NOT_FOUND",
        message: "Invalid or inactive coupon code.",
      }),
      "INR"
    );
    assert.equal(notFound.code, "COUPON_NOT_FOUND");
    assert.equal(notFound.isDeterministicInvalidation, true);
    assert.equal(notFound.isNetworkError, false);
    assert.match(notFound.message, /invalid or no longer active/i);

    const expired = parseCouponError(
      new ApiClientError({
        status: 400,
        code: "COUPON_EXPIRED",
        message: "This coupon has expired.",
      }),
      "INR"
    );
    assert.equal(expired.isDeterministicInvalidation, true);
    assert.match(expired.message, /expired/i);

    const limitReached = parseCouponError(
      new ApiClientError({
        status: 400,
        code: "COUPON_USAGE_LIMIT_REACHED",
        message: "Limit reached",
      }),
      "USD"
    );
    assert.equal(limitReached.isDeterministicInvalidation, true);
    assert.match(limitReached.message, /redemption limit/i);

    const minSubtotal = parseCouponError(
      new ApiClientError({
        status: 400,
        code: "COUPON_MIN_SUBTOTAL_NOT_MET",
        message: "Minimum cart subtotal not met.",
        details: [
          {
            field: "couponCode",
            currency: "INR",
            requiredMinSubtotal: "15000.00",
            currentSubtotal: "12000.00",
            shortfallAmount: "3000.00",
          },
        ],
      }),
      "INR"
    );
    assert.equal(minSubtotal.isDeterministicInvalidation, true);
    assert.equal(minSubtotal.shortfallAmount, 3000);
    assert.equal(minSubtotal.requiredMinSubtotal, 15000);
    assert.match(minSubtotal.message, /3,000/);
    assert.match(minSubtotal.message, /15,000/);

    const network = parseCouponError(
      new ApiClientError({
        status: 0,
        code: "NETWORK_ERROR",
        message: "Network down",
        isNetworkError: true,
      }),
      "USD"
    );
    assert.equal(network.isNetworkError, true);
    assert.equal(network.isDeterministicInvalidation, false);
  });

  it("formats discount percentages, eligibility, and expiry dates cleanly", () => {
    assert.equal(formatDiscountPercentage("10.00"), "10%");
    assert.equal(formatDiscountPercentage("12.50"), "12.5%");
    assert.equal(formatDiscountPercentage("0"), "0%");

    const eligible = getPublicCouponEligibility(
      { minCartSubtotal: "15000.00" },
      18000
    );
    assert.deepEqual(eligible, {
      isEligible: true,
      minSubtotal: 15000,
      shortfall: 0,
    });

    const ineligible = getPublicCouponEligibility(
      { minCartSubtotal: "15000.00" },
      11500.5
    );
    assert.deepEqual(ineligible, {
      isEligible: false,
      minSubtotal: 15000,
      shortfall: 3499.5,
    });

    assert.equal(formatCouponExpiry(null), null);
    assert.equal(formatCouponExpiry("not-a-date"), null);
    assert.match(
      formatCouponExpiry("2026-12-31T23:59:59.000Z") ?? "",
      /^Valid until .*2026$/
    );
  });
});

describe("cart storage & Redux coupon state", () => {
  it("preserves backward compatibility with v1 localStorage carts without coupons", () => {
    const legacyRaw = JSON.stringify({
      version: CART_STORAGE_VERSION,
      carts: {
        IN: [
          {
            productId: "p-1",
            variantId: "v-1",
            slug: "yellow-sapphire",
            quantity: 1,
            addedAt: "2026-11-20T00:00:00.000Z",
          },
        ],
        US: [],
      },
    });

    const parsed = parseStoredCart(legacyRaw);
    assert.equal(parsed.carts.IN.length, 1);
    assert.deepEqual(parsed.coupons, { IN: null, US: null });
  });

  it("serializes and sanitizes persisted coupon codes per market", () => {
    const serialized = serializeStoredCart({
      version: CART_STORAGE_VERSION,
      carts: {
        IN: [
          {
            productId: "p-1",
            variantId: "v-1",
            slug: "yellow-sapphire",
            quantity: 2,
            addedAt: "2026-11-20T00:00:00.000Z",
          },
        ],
        US: [],
      },
      coupons: {
        IN: "festive10",
        US: "USONLY20",
      },
    });

    const parsed = parseStoredCart(serialized);
    // IN has items -> sanitized uppercase coupon preserved
    assert.equal(parsed.coupons?.IN, "FESTIVE10");
    // US cart is empty -> orphaned coupon code dropped
    assert.equal(parsed.coupons?.US, null);
  });

  it("enforces single coupon per market, regional isolation, and automatic cleanup", () => {
    const store = makeStore();
    store.dispatch(
      addCartEntry({
        country: "IN",
        productId: "p-1",
        variantId: "v-1",
        slug: "yellow-sapphire",
        quantity: 2,
        liveMaxStock: 5,
      })
    );
    store.dispatch(
      addCartEntry({
        country: "US",
        productId: "p-2",
        variantId: "v-2",
        slug: "rudraksha-mala",
        quantity: 1,
        liveMaxStock: 5,
      })
    );

    // Apply first coupon in IN
    store.dispatch(setAppliedCoupon({ country: "IN", code: "FESTIVE10" }));
    assert.equal(store.getState().cart.appliedCoupons.IN, "FESTIVE10");
    assert.equal(store.getState().cart.appliedCoupons.US, null);

    // Replace with second coupon in IN (strictly one at a time)
    store.dispatch(setAppliedCoupon({ country: "IN", code: "VIP20" }));
    assert.equal(store.getState().cart.appliedCoupons.IN, "VIP20");

    // Apply separate coupon in US without affecting IN
    store.dispatch(setAppliedCoupon({ country: "US", code: "USA15" }));
    assert.equal(store.getState().cart.appliedCoupons.IN, "VIP20");
    assert.equal(store.getState().cart.appliedCoupons.US, "USA15");

    // Clear with notice & dismiss
    store.dispatch(
      clearAppliedCoupon({
        country: "IN",
        notice: "VIP20 was removed: minimum not met.",
      })
    );
    assert.equal(store.getState().cart.appliedCoupons.IN, null);
    assert.equal(
      store.getState().cart.couponNotice.IN,
      "VIP20 was removed: minimum not met."
    );
    store.dispatch(dismissCouponNotice("IN"));
    assert.equal(store.getState().cart.couponNotice.IN, null);

    // Removing last item in US clears US coupon automatically
    store.dispatch(removeCartEntry({ country: "US", variantId: "v-2" }));
    assert.equal(store.getState().cart.appliedCoupons.US, null);

    // Setting quantity to 0 on last item in IN clears IN coupon
    store.dispatch(setAppliedCoupon({ country: "IN", code: "FESTIVE10" }));
    store.dispatch(
      updateCartEntryQuantity({
        country: "IN",
        variantId: "v-1",
        nextQuantity: 0,
      })
    );
    assert.equal(store.getState().cart.appliedCoupons.IN, null);

    // Hydrate + clearMarketCart clears coupon too
    store.dispatch(
      hydrateCart({
        version: CART_STORAGE_VERSION,
        carts: {
          IN: [
            {
              productId: "p-1",
              variantId: "v-1",
              slug: "yellow-sapphire",
              quantity: 1,
              addedAt: "2026-11-20T00:00:00.000Z",
            },
          ],
          US: [],
        },
        coupons: { IN: "FESTIVE10", US: null },
      })
    );
    assert.equal(store.getState().cart.appliedCoupons.IN, "FESTIVE10");
    store.dispatch(clearMarketCart("IN"));
    assert.equal(store.getState().cart.appliedCoupons.IN, null);
  });
});
