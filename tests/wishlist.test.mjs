import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "./register-ts.mjs";

const {
  WISHLIST_STORAGE_VERSION,
  parseStoredWishlist,
  reconcileWishlistWithCatalog,
  removeStoredWishlistEntry,
  restoreStoredWishlistEntry,
  serializeStoredWishlist,
  toggleStoredWishlistEntry,
} = await import("@/lib/wishlist");

const { makeStore } = await import("@/store");
const {
  setAccountSuspended,
  setAuthenticatedUser,
  setUnauthenticated,
} = await import("@/store/slices/auth.slice");
const {
  clearMarketWishlist,
  removeWishlistEntry,
  toggleWishlistEntry,
  undoRemoveWishlistEntry,
} = await import("@/store/slices/wishlist.slice");

function makeVariantProduct() {
  return {
    id: "prod-var",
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
    variantOptions: [{ name: "Weight", values: ["5 Ratti", "7 Ratti"] }],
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
        altText: "Pukhraj front",
        isPrimary: true,
        sortOrder: 0,
      },
    ],
    certificate: {
      url: "https://res.cloudinary.com/demo/raw/upload/cert.pdf",
      resourceType: "raw",
      label: "IGI Certified",
    },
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
      totalStock: 2,
      variantCount: 2,
    },
    defaultVariantId: "var-1",
    variants: [
      {
        id: "var-1",
        sku: "JPK-YS-5R",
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
        sku: "JPK-YS-7R",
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

function makeSimpleProduct() {
  return {
    ...makeVariantProduct(),
    id: "prod-simple",
    name: "5 Mukhi Rudraksha",
    slug: "5-mukhi-rudraksha",
    productType: "simple",
    variantOptions: [],
    pricing: {
      country: "IN",
      currency: "INR",
      price: "1500.00",
      salePrice: null,
      effectivePrice: "1500.00",
      minPrice: "1500.00",
      maxPrice: "1500.00",
      discountPercent: 0,
      taxInclusive: true,
      taxLabel: "GST",
      taxRate: "5.00",
    },
    variants: [
      {
        id: "var-simple",
        sku: "JPK-RUD-5M",
        title: "Default",
        optionValues: null,
        country: "IN",
        currency: "INR",
        price: "1500.00",
        salePrice: null,
        effectivePrice: "1500.00",
        discountPercent: 0,
        stockQuantity: 10,
        inStock: true,
        isLowStock: false,
        isOutOfStock: false,
        isPurchasable: true,
        isDefault: true,
        sortOrder: 0,
      },
    ],
  };
}

describe("parseStoredWishlist & serializeStoredWishlist", () => {
  it("recovers safely from null, invalid JSON, or wrong version", () => {
    assert.deepEqual(parseStoredWishlist(null).wishlists, { IN: [], US: [] });
    assert.deepEqual(parseStoredWishlist("{bad").wishlists, { IN: [], US: [] });
    assert.deepEqual(
      parseStoredWishlist(JSON.stringify({ version: 2, wishlists: {} }))
        .wishlists,
      { IN: [], US: [] }
    );
  });

  it("sanitizes entries, deduplicates by productId, and stores only minimal keys", () => {
    const raw = JSON.stringify({
      version: WISHLIST_STORAGE_VERSION,
      wishlists: {
        IN: [
          {
            productId: "prod-1",
            slug: "Ceylon-Yellow-Sapphire",
            variantId: "var-1",
            addedAt: "2026-11-26T00:00:00.000Z",
          },
          {
            productId: "prod-1",
            slug: "ceylon-yellow-sapphire",
            variantId: null,
          },
          { productId: "", slug: "missing-id" },
        ],
        US: [
          {
            productId: "prod-us",
            slug: "rudraksha-bracelet",
            variantId: null,
            addedAt: "2026-11-26T00:00:00.000Z",
          },
        ],
      },
    });

    const parsed = parseStoredWishlist(raw);
    assert.equal(parsed.wishlists.IN.length, 1);
    assert.equal(parsed.wishlists.IN[0].slug, "ceylon-yellow-sapphire");
    assert.equal(parsed.wishlists.US.length, 1);

    const reparsed = JSON.parse(serializeStoredWishlist(parsed));
    assert.deepEqual(Object.keys(reparsed.wishlists.IN[0]).sort(), [
      "addedAt",
      "productId",
      "slug",
      "variantId",
    ]);
  });
});

describe("wishlist toggle, remove, restore & live catalog reconciliation", () => {
  it("toggles entries cleanly and supports remove + undo", () => {
    const first = toggleStoredWishlistEntry([], {
      productId: "p1",
      slug: "gem-1",
      variantId: "v1",
    });
    assert.equal(first.action, "added");
    assert.equal(first.entries.length, 1);

    const second = toggleStoredWishlistEntry(first.entries, {
      productId: "p1",
      slug: "gem-1",
    });
    assert.equal(second.action, "removed");
    assert.equal(second.entries.length, 0);

    const restored = restoreStoredWishlistEntry(
      second.entries,
      second.removedEntry
    );
    assert.equal(restored.length, 1);

    const removed = removeStoredWishlistEntry(restored, "p1");
    assert.equal(removed.entries.length, 0);
  });

  it("reconciles simple, PDP-saved variant, card-saved multi-variant, OOS, and 404 items accurately", () => {
    const simple = makeSimpleProduct();
    const variantProd = makeVariantProduct();
    const map = new Map([
      [simple.slug, simple],
      [variantProd.slug, variantProd],
      ["deleted-item", "not_found"],
    ]);

    const items = reconcileWishlistWithCatalog(
      [
        // Simple product saved from ProductCard -> resolves directly to available
        {
          productId: simple.id,
          slug: simple.slug,
          variantId: null,
          addedAt: "2026-11-26T00:00:00.000Z",
        },
        // Multi-variant saved from PDP with in-stock variant -> available
        {
          productId: variantProd.id,
          slug: variantProd.slug,
          variantId: "var-1",
          addedAt: "2026-11-26T00:00:00.000Z",
        },
        // Multi-variant saved from PDP with OOS variant -> out_of_stock
        {
          productId: "prod-var-oos",
          slug: variantProd.slug,
          variantId: "var-2",
          addedAt: "2026-11-26T00:00:00.000Z",
        },
        // Multi-variant saved from ProductCard (variantId: null) -> select_variant
        {
          productId: "prod-var-card",
          slug: variantProd.slug,
          variantId: null,
          addedAt: "2026-11-26T00:00:00.000Z",
        },
        // Removed product -> unavailable
        {
          productId: "prod-gone",
          slug: "deleted-item",
          variantId: null,
          addedAt: "2026-11-26T00:00:00.000Z",
        },
      ],
      map,
      "IN"
    );

    assert.equal(items[0].status, "available");
    assert.equal(items[0].resolvedVariant?.id, "var-simple");

    assert.equal(items[1].status, "available");
    assert.equal(items[1].resolvedVariant?.id, "var-1");
    assert.equal(items[1].effectivePrice, 18000);

    assert.equal(items[2].status, "out_of_stock");

    assert.equal(items[3].status, "select_variant");
    assert.equal(items[3].hasPriceRange, true);
    assert.equal(items[3].minPrice, 18000);

    assert.equal(items[4].status, "unavailable");
  });
});

describe("Redux store — wishlistSlice auth independence", () => {
  it("remains unchanged during login, logout, and account suspension", () => {
    const store = makeStore();

    store.dispatch(
      toggleWishlistEntry({
        country: "US",
        productId: "prod-1",
        slug: "ceylon-yellow-sapphire",
        variantId: "var-1",
      })
    );
    assert.equal(store.getState().wishlist.wishlists.US.length, 1);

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
    assert.equal(store.getState().wishlist.wishlists.US.length, 1);

    store.dispatch(setUnauthenticated());
    assert.equal(store.getState().wishlist.wishlists.US.length, 1);

    store.dispatch(setAccountSuspended("Suspended"));
    assert.equal(store.getState().wishlist.wishlists.US.length, 1);

    store.dispatch(removeWishlistEntry({ country: "US", productId: "prod-1" }));
    assert.equal(store.getState().wishlist.wishlists.US.length, 0);

    store.dispatch(undoRemoveWishlistEntry());
    assert.equal(store.getState().wishlist.wishlists.US.length, 1);

    store.dispatch(clearMarketWishlist("US"));
    assert.equal(store.getState().wishlist.wishlists.US.length, 0);
  });
});
