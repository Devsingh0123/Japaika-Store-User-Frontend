import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "./register-ts.mjs";

const {
  buildBuyNowCheckoutPath,
  clearBuyNowItem,
  parseBuyNowItem,
  parseCheckoutMode,
  saveBuyNowItem,
} = await import("@/lib/buy-now");
const { resolveSafeRedirectPath } = await import("@/lib/auth-helpers");
const { computeCartSummary, reconcileCartWithCatalog } = await import(
  "@/lib/cart"
);
const { makeStore } = await import("@/store");
const { addCartEntry, setAppliedCoupon } = await import(
  "@/store/slices/cart.slice"
);

function makeSampleProduct() {
  return {
    id: "prod-1",
    name: "Ceylon Yellow Sapphire",
    slug: "ceylon-yellow-sapphire",
    productType: "variant",
    isFeatured: true,
    shortDescription: null,
    description: null,
    traditionalSignificance: null,
    wearingInstructions: null,
    careInstructions: null,
    specifications: [],
    variantOptions: [],
    category: { id: "cat-1", name: "Gemstones", slug: "gemstones", parent: null },
    media: [],
    certificate: null,
    tax: { taxInclusive: true, label: "GST", rate: "3.00", hsnCode: "7103" },
    shipping: null,
    seo: { title: null, description: null },
    pricing: {
      country: "IN",
      currency: "INR",
      price: "20000.00",
      salePrice: "18000.00",
      effectivePrice: "18000.00",
      minPrice: "18000.00",
      maxPrice: "18000.00",
      discountPercent: 10,
      taxInclusive: true,
      taxLabel: "GST",
      taxRate: "3.00",
    },
    availability: {
      inStock: true,
      isOutOfStock: false,
      isPurchasable: true,
      totalStock: 2,
      variantCount: 2,
    },
    defaultVariantId: "var-1",
    variants: [
      {
        id: "var-1",
        sku: "JPK-YS-1",
        title: "5 Ratti",
        optionValues: { Weight: "5 Ratti" },
        country: "IN",
        currency: "INR",
        price: "20000.00",
        salePrice: "18000.00",
        effectivePrice: "18000.00",
        discountPercent: 10,
        stockQuantity: 2,
        inStock: true,
        isLowStock: true,
        isOutOfStock: false,
        isPurchasable: true,
        isDefault: true,
        sortOrder: 0,
      },
      {
        id: "var-2",
        sku: "JPK-YS-2",
        title: "7 Ratti",
        optionValues: { Weight: "7 Ratti" },
        country: "IN",
        currency: "INR",
        price: "25000.00",
        salePrice: null,
        effectivePrice: "25000.00",
        discountPercent: 0,
        stockQuantity: 0,
        inStock: false,
        isLowStock: false,
        isOutOfStock: true,
        isPurchasable: false,
        isDefault: false,
        sortOrder: 1,
      },
    ],
    publishedAt: "2026-11-23T08:00:00.000Z",
  };
}

describe("Buy Now helpers", () => {
  it("parses checkout mode and builds ?mode=buy-now URLs preserved across login redirects", () => {
    assert.equal(parseCheckoutMode("buy-now"), "buy-now");
    assert.equal(parseCheckoutMode(" BUY-NOW "), "buy-now");
    assert.equal(parseCheckoutMode("cart"), "cart");
    assert.equal(parseCheckoutMode(undefined), "cart");

    const inPath = buildBuyNowCheckoutPath("IN");
    const usPath = buildBuyNowCheckoutPath("US");
    assert.equal(inPath, "/in/checkout?mode=buy-now");
    assert.equal(usPath, "/us/checkout?mode=buy-now");
    assert.equal(resolveSafeRedirectPath(inPath, "/in/account"), inPath);
    assert.equal(resolveSafeRedirectPath(usPath, "/us/account"), usPath);
  });

  it("parses stored Buy Now payloads, clamps quantity, and rejects malformed data", () => {
    const valid = parseBuyNowItem(
      JSON.stringify({
        country: "IN",
        productId: " prod-1 ",
        variantId: " var-1 ",
        slug: "Ceylon-Yellow-Sapphire",
        quantity: 120,
        addedAt: "2026-12-07T10:00:00.000Z",
      })
    );
    assert.deepEqual(valid, {
      country: "IN",
      productId: "prod-1",
      variantId: "var-1",
      slug: "ceylon-yellow-sapphire",
      quantity: 99,
      addedAt: "2026-12-07T10:00:00.000Z",
    });

    assert.equal(parseBuyNowItem(null), null);
    assert.equal(parseBuyNowItem("{bad json"), null);
    assert.equal(
      parseBuyNowItem(
        JSON.stringify({
          country: "UK",
          productId: "p",
          variantId: "v",
          slug: "s",
          quantity: 1,
        })
      ),
      null
    );
    assert.equal(
      parseBuyNowItem(
        JSON.stringify({
          country: "IN",
          productId: "p",
          variantId: "v",
          slug: "s",
          quantity: 0,
        })
      ),
      null
    );
  });

  it("reconciles live catalog pricing/stock and leaves Redux cart and coupons untouched", () => {
    const product = makeSampleProduct();
    const productsBySlug = new Map([[product.slug, product]]);

    const buyNowEntry = parseBuyNowItem(
      JSON.stringify({
        country: "IN",
        productId: product.id,
        variantId: "var-1",
        slug: product.slug,
        quantity: 4,
        addedAt: "2026-12-07T10:00:00.000Z",
      })
    );
    assert.ok(buyNowEntry);

    const { items, clamps } = reconcileCartWithCatalog(
      [buyNowEntry],
      productsBySlug,
      "IN"
    );
    assert.equal(clamps.length, 1);
    assert.equal(items[0].quantity, 2);
    assert.equal(items[0].status, "available");
    assert.equal(computeCartSummary(items, "IN").subtotal, 36000);

    const oosEntry = { ...buyNowEntry, variantId: "var-2", quantity: 1 };
    const oos = reconcileCartWithCatalog([oosEntry], productsBySlug, "IN");
    assert.equal(oos.items[0].status, "out_of_stock");
    assert.equal(computeCartSummary(oos.items, "IN").unavailableCount, 1);

    const store = makeStore();
    store.dispatch(
      addCartEntry({
        country: "IN",
        productId: "cart-prod",
        variantId: "cart-var-1",
        slug: "rudraksha-mala",
        quantity: 2,
        liveMaxStock: 5,
      })
    );
    store.dispatch(setAppliedCoupon({ country: "IN", code: "SAVE10" }));

    saveBuyNowItem(buyNowEntry);
    clearBuyNowItem();

    const cartState = store.getState().cart;
    assert.equal(cartState.carts.IN.length, 1);
    assert.equal(cartState.carts.IN[0].variantId, "cart-var-1");
    assert.equal(cartState.carts.IN[0].quantity, 2);
    assert.equal(cartState.appliedCoupons.IN, "SAVE10");
  });
});
