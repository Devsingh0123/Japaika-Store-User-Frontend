import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "./register-ts.mjs";

const {
  CART_STORAGE_VERSION,
  addStoredCartEntry,
  computeCartSummary,
  formatCartTaxSummary,
  formatCartVariantLabel,
  parseStoredCart,
  reconcileCartWithCatalog,
  removeStoredCartEntry,
  restoreStoredCartEntry,
  serializeStoredCart,
  updateStoredCartQuantity,
} = await import("@/lib/cart");

const { makeStore } = await import("@/store");
const {
  setAccountSuspended,
  setAuthenticatedUser,
  setUnauthenticated,
} = await import("@/store/slices/auth.slice");
const {
  addCartEntry,
  applyStockClamps,
  clearMarketCart,
  openCartDrawer,
  removeCartEntry,
  undoRemoveCartEntry,
} = await import("@/store/slices/cart.slice");
const {
  closeAllShellOverlays,
  openMobileNav,
  toggleSearchPanel,
} = await import("@/store/slices/ui.slice");

function makeSampleProduct(overrides = {}) {
  return {
    id: "prod-1",
    name: "Ceylon Yellow Sapphire",
    slug: "ceylon-yellow-sapphire",
    productType: "variant",
    isFeatured: true,
    shortDescription: "Natural unheated Pukhraj",
    description: null,
    traditionalSignificance: null,
    wearingInstructions: null,
    careInstructions: null,
    specifications: [],
    variantOptions: [
      { name: "Weight", values: ["5 Ratti", "7 Ratti"] },
      { name: "Metal", values: ["Gold", "Panchdhatu"] },
    ],
    category: {
      id: "cat-1",
      name: "Yellow Sapphire",
      slug: "yellow-sapphire",
      parent: null,
    },
    media: [
      {
        id: "m-1",
        mediaType: "image",
        mediaUrl: "https://res.cloudinary.com/demo/image/upload/pukhraj.webp",
        thumbnailUrl: null,
        mimeType: "image/webp",
        durationSeconds: null,
        altText: "Ceylon Yellow Sapphire front",
        isPrimary: true,
        sortOrder: 0,
      },
    ],
    certificate: {
      url: "https://res.cloudinary.com/demo/raw/upload/cert.pdf",
      resourceType: "raw",
      label: "IGI Certified",
    },
    tax: {
      taxInclusive: true,
      label: "GST",
      rate: "3.00",
      hsnCode: "7103",
    },
    shipping: null,
    seo: { title: null, description: null },
    pricing: {
      country: "IN",
      currency: "INR",
      price: "20000.00",
      salePrice: "18000.00",
      effectivePrice: "18000.00",
      minPrice: "18000.00",
      maxPrice: "25000.00",
      discountPercent: 10,
      taxInclusive: true,
      taxLabel: "GST",
      taxRate: "3.00",
    },
    availability: {
      inStock: true,
      isOutOfStock: false,
      isPurchasable: true,
      totalStock: 3,
      variantCount: 2,
    },
    defaultVariantId: "var-1",
    variants: [
      {
        id: "var-1",
        sku: "JPK-YS-5R-G",
        title: "5 Ratti / Gold",
        optionValues: { Weight: "5 Ratti", Metal: "Gold" },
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
        sku: "JPK-YS-7R-P",
        title: "7 Ratti / Panchdhatu",
        optionValues: { Weight: "7 Ratti", Metal: "Panchdhatu" },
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
    ...overrides,
  };
}

describe("parseStoredCart & serializeStoredCart", () => {
  it("falls back safely on null, malformed JSON, or unsupported schema version", () => {
    assert.deepEqual(parseStoredCart(null).carts, { IN: [], US: [] });
    assert.deepEqual(parseStoredCart("{broken json").carts, { IN: [], US: [] });
    assert.deepEqual(
      parseStoredCart(JSON.stringify({ version: 99, carts: { IN: [] } })).carts,
      { IN: [], US: [] }
    );
  });

  it("sanitizes invalid entries, deduplicates variantIds, and keeps IN/US isolated", () => {
    const raw = JSON.stringify({
      version: CART_STORAGE_VERSION,
      carts: {
        IN: [
          {
            productId: "prod-1",
            variantId: "var-1",
            slug: "Ceylon-Yellow-Sapphire",
            quantity: 2,
            addedAt: "2026-11-26T00:00:00.000Z",
          },
          // Duplicate variantId should be dropped
          {
            productId: "prod-1",
            variantId: "var-1",
            slug: "ceylon-yellow-sapphire",
            quantity: 5,
            addedAt: "2026-11-26T00:00:00.000Z",
          },
          // Invalid quantity should be dropped
          {
            productId: "prod-2",
            variantId: "var-bad",
            slug: "bad-item",
            quantity: 0,
          },
        ],
        US: [
          {
            productId: "prod-us",
            variantId: "var-us-1",
            slug: "rudraksha-mala",
            quantity: 1,
            addedAt: "2026-11-26T00:00:00.000Z",
          },
        ],
      },
    });

    const parsed = parseStoredCart(raw);
    assert.equal(parsed.carts.IN.length, 1);
    assert.equal(parsed.carts.IN[0].slug, "ceylon-yellow-sapphire");
    assert.equal(parsed.carts.US.length, 1);
    assert.equal(parsed.carts.US[0].variantId, "var-us-1");

    // Serialized payload contains only minimal reference keys (no prices or stock)
    const serialized = serializeStoredCart(parsed);
    const reparsed = JSON.parse(serialized);
    assert.deepEqual(Object.keys(reparsed.carts.IN[0]).sort(), [
      "addedAt",
      "productId",
      "quantity",
      "slug",
      "variantId",
    ]);
  });
});

describe("cart entry mutations & stock caps", () => {
  it("enforces live stock caps including single-unit unique gemstones", () => {
    const first = addStoredCartEntry(
      [],
      {
        productId: "prod-1",
        variantId: "var-unique",
        slug: "unique-gem",
        quantity: 3,
      },
      1
    );
    assert.equal(first.result.status, "capped");
    assert.equal(first.entries[0].quantity, 1);

    const second = addStoredCartEntry(
      first.entries,
      {
        productId: "prod-1",
        variantId: "var-unique",
        slug: "unique-gem",
        quantity: 1,
      },
      1
    );
    assert.equal(second.result.status, "capped");
    assert.equal(second.entries[0].quantity, 1);

    const oos = addStoredCartEntry(
      [],
      {
        productId: "prod-1",
        variantId: "var-oos",
        slug: "oos-gem",
        quantity: 1,
      },
      0
    );
    assert.equal(oos.result.status, "out_of_stock");
    assert.equal(oos.entries.length, 0);
  });

  it("supports quantity updates, removal, and undo restoration", () => {
    const { entries: added } = addStoredCartEntry(
      [],
      { productId: "p1", variantId: "v1", slug: "s1", quantity: 1 },
      5
    );

    const { entries: updated, result: updResult } = updateStoredCartQuantity(
      added,
      "v1",
      7,
      5
    );
    assert.equal(updResult.status, "capped");
    assert.equal(updated[0].quantity, 5);

    const { entries: afterRemove, removedEntry } = removeStoredCartEntry(
      updated,
      "v1"
    );
    assert.equal(afterRemove.length, 0);
    assert.equal(removedEntry?.variantId, "v1");

    const restored = restoreStoredCartEntry(afterRemove, removedEntry);
    assert.equal(restored.length, 1);
    assert.equal(restored[0].quantity, 5);
  });
});

describe("reconcileCartWithCatalog & computeCartSummary", () => {
  it("clamps quantities when live stock drops and excludes out-of-stock or 404 items from subtotal", () => {
    const product = makeSampleProduct();
    const productsBySlug = new Map([
      [product.slug, product],
      ["deleted-piece", "not_found"],
    ]);

    const storedEntries = [
      // Stored qty 4 exceeds live stock 2 -> must clamp to 2
      {
        productId: "prod-1",
        variantId: "var-1",
        slug: product.slug,
        quantity: 4,
        addedAt: "2026-11-26T00:00:00.000Z",
      },
      // Variant 2 is out of stock
      {
        productId: "prod-1",
        variantId: "var-2",
        slug: product.slug,
        quantity: 1,
        addedAt: "2026-11-26T00:00:00.000Z",
      },
      // Removed product -> unavailable
      {
        productId: "prod-old",
        variantId: "var-old",
        slug: "deleted-piece",
        quantity: 1,
        addedAt: "2026-11-26T00:00:00.000Z",
      },
    ];

    const { items, clamps } = reconcileCartWithCatalog(
      storedEntries,
      productsBySlug,
      "IN"
    );

    assert.equal(clamps.length, 1);
    assert.deepEqual(clamps[0], {
      variantId: "var-1",
      previousQuantity: 4,
      clampedQuantity: 2,
    });

    assert.equal(items[0].status, "available");
    assert.equal(items[0].quantity, 2);
    assert.equal(items[0].adjustedFromQuantity, 4);
    assert.equal(items[0].effectivePrice, 18000);
    assert.equal(
      formatCartVariantLabel(items[0]),
      "Weight: 5 Ratti · Metal: Gold"
    );

    assert.equal(items[1].status, "out_of_stock");
    assert.equal(items[2].status, "unavailable");

    const summary = computeCartSummary(items, "IN");
    assert.equal(summary.purchasableItemCount, 2);
    assert.equal(summary.unavailableCount, 2);
    assert.equal(summary.subtotal, 36000);
    assert.equal(summary.originalSubtotal, 40000);
    assert.equal(summary.totalSavings, 4000);
    assert.equal(summary.currency, "INR");
  });
});

describe("Redux store — cartSlice auth independence & overlay coordination", () => {
  it("keeps cart state completely unchanged across login, logout, and suspension", () => {
    const store = makeStore();

    store.dispatch(
      addCartEntry({
        country: "US",
        productId: "prod-1",
        variantId: "var-1",
        slug: "ceylon-yellow-sapphire",
        quantity: 2,
        liveMaxStock: 5,
      })
    );
    assert.equal(store.getState().cart.carts.US.length, 1);
    assert.equal(store.getState().cart.carts.US[0].quantity, 2);

    store.dispatch(
      setAuthenticatedUser({
        id: "u1",
        email: "buyer@japaika.com",
        fullName: "Ananya",
        phone: null,
        isEmailVerified: true,
        status: "active",
        lastLoginAt: null,
        createdAt: null,
      })
    );
    assert.equal(store.getState().cart.carts.US[0].quantity, 2);

    store.dispatch(setUnauthenticated());
    assert.equal(store.getState().cart.carts.US[0].quantity, 2);

    store.dispatch(setAccountSuspended("Suspended"));
    assert.equal(store.getState().cart.carts.US[0].quantity, 2);

    // Verify stock clamp persistence, remove/undo, and clear
    store.dispatch(
      applyStockClamps({
        country: "US",
        clamps: [{ variantId: "var-1", previousQuantity: 2, clampedQuantity: 1 }],
      })
    );
    assert.equal(store.getState().cart.carts.US[0].quantity, 1);
    assert.equal(store.getState().cart.stockAdjustments["US:var-1"], 2);

    store.dispatch(removeCartEntry({ country: "US", variantId: "var-1" }));
    assert.equal(store.getState().cart.carts.US.length, 0);
    store.dispatch(undoRemoveCartEntry());
    assert.equal(store.getState().cart.carts.US.length, 1);

    store.dispatch(clearMarketCart("US"));
    assert.equal(store.getState().cart.carts.US.length, 0);
  });

  it("keeps CartDrawer, MobileNavDrawer, and SearchPanel mutually exclusive", () => {
    const store = makeStore();

    store.dispatch(openMobileNav());
    assert.equal(store.getState().ui.mobileNavOpen, true);

    store.dispatch(openCartDrawer());
    assert.equal(store.getState().cart.isDrawerOpen, true);
    assert.equal(store.getState().ui.mobileNavOpen, false);
    assert.equal(store.getState().ui.searchPanelOpen, false);

    store.dispatch(toggleSearchPanel());
    assert.equal(store.getState().ui.searchPanelOpen, true);
    assert.equal(store.getState().cart.isDrawerOpen, false);

    store.dispatch(openCartDrawer());
    store.dispatch(closeAllShellOverlays());
    assert.equal(store.getState().cart.isDrawerOpen, false);
    assert.equal(store.getState().ui.mobileNavOpen, false);
    assert.equal(store.getState().ui.searchPanelOpen, false);
  });
});

describe("formatCartTaxSummary", () => {
  it("formats uniform and mixed backend tax labels and rates cleanly", () => {
    assert.equal(
      formatCartTaxSummary([
        { status: "available", taxLabel: "GST", taxRate: "3.00" },
      ]),
      "Inclusive of 3% GST"
    );
    assert.equal(
      formatCartTaxSummary([
        { status: "available", taxLabel: "Sales Tax", taxRate: "8.25" },
        { status: "available", taxLabel: "Sales Tax", taxRate: "8.25" },
      ]),
      "Inclusive of 8.25% Sales Tax"
    );
    assert.equal(
      formatCartTaxSummary([
        { status: "available", taxLabel: "GST", taxRate: "3.00" },
        { status: "available", taxLabel: "GST", taxRate: "12.00" },
      ]),
      "Inclusive of GST"
    );
    assert.equal(
      formatCartTaxSummary([
        { status: "available", taxLabel: "Sales Tax", taxRate: "0.00" },
      ]),
      "Inclusive of Sales Tax"
    );
    assert.equal(formatCartTaxSummary([]), "Inclusive of taxes");
  });
});
