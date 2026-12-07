import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "./register-ts.mjs";

const {
  buildMarqueeItems,
  getProductCardViewModel,
  isNextOptimizedImageUrl,
  resolveSafeCtaHref,
  selectEditorialSpotlightProduct,
  selectHomepageProductSets,
  selectNewArrivalsForHomepage,
} = await import("../src/lib/homepage.ts");

function makeProduct(id, isFeatured = false) {
  return {
    id,
    name: `Product ${id}`,
    slug: `product-${id}`,
    shortDescription: null,
    productType: "simple",
    isFeatured,
    category: {
      id: "cat-1",
      name: "Gemstones",
      slug: "gemstones",
      parent: null,
    },
    primaryMedia: null,
    pricing: {
      price: "10000.00",
      salePrice: null,
      effectivePrice: "10000.00",
      minPrice: "10000.00",
      maxPrice: "10000.00",
      discountPercent: 0,
      taxInclusive: true,
      taxLabel: "GST",
      taxRate: "3.00",
    },
    availability: {
      inStock: true,
      isOutOfStock: false,
      isPurchasable: true,
      totalStock: 1,
      variantCount: 1,
    },
    hasCertificate: true,
    publishedAt: "2026-11-23T08:00:00.000Z",
  };
}

describe("resolveSafeCtaHref", () => {
  it("accepts safe relative paths", () => {
    assert.deepEqual(resolveSafeCtaHref(" /categories/gemstones "), {
      href: "/categories/gemstones",
      isExternal: false,
    });
  });

  it("accepts explicit http/https URLs", () => {
    assert.deepEqual(resolveSafeCtaHref("https://japaika.com/guide"), {
      href: "https://japaika.com/guide",
      isExternal: true,
    });
    assert.deepEqual(resolveSafeCtaHref("http://localhost:3000/products"), {
      href: "http://localhost:3000/products",
      isExternal: true,
    });
  });

  it("rejects protocol-relative, javascript:, data:, and empty URLs", () => {
    assert.equal(resolveSafeCtaHref(null), null);
    assert.equal(resolveSafeCtaHref("   "), null);
    assert.equal(resolveSafeCtaHref("//evil.example/steal"), null);
    assert.equal(resolveSafeCtaHref("javascript:alert(1)"), null);
    assert.equal(resolveSafeCtaHref("data:text/html,<script>"), null);
    assert.equal(resolveSafeCtaHref("categories/gemstones"), null);
  });
});

describe("isNextOptimizedImageUrl", () => {
  it("allows local paths and Cloudinary HTTPS URLs", () => {
    assert.equal(isNextOptimizedImageUrl("/japaikaLogo.svg"), true);
    assert.equal(
      isNextOptimizedImageUrl(
        "https://res.cloudinary.com/demo/image/upload/v1/japaika-ecom/banners/hero.webp"
      ),
      true
    );
  });

  it("returns false for non-Cloudinary external URLs, http Cloudinary, protocol-relative, or empty", () => {
    assert.equal(isNextOptimizedImageUrl("https://images.unsplash.com/photo-1"), false);
    assert.equal(
      isNextOptimizedImageUrl("http://res.cloudinary.com/demo/image/upload/v1/a.webp"),
      false
    );
    assert.equal(isNextOptimizedImageUrl("//res.cloudinary.com/demo/a.webp"), false);
    assert.equal(isNextOptimizedImageUrl(""), false);
    assert.equal(isNextOptimizedImageUrl(null), false);
  });
});

describe("selectHomepageProductSets", () => {
  it("handles completely empty catalogs", () => {
    const result = selectHomepageProductSets([], []);
    assert.deepEqual(result.primaryProducts, []);
    assert.equal(result.isUsingNewestFallback, true);
    assert.deepEqual(result.newArrivals, []);
    assert.equal(result.spotlightProduct, null);
  });

  it("falls back to newest items when no products are featured without duplicating into newArrivals", () => {
    const newest = [makeProduct("p1"), makeProduct("p2")];
    const result = selectHomepageProductSets([], newest);
    assert.equal(result.isUsingNewestFallback, true);
    assert.deepEqual(
      result.primaryProducts.map((p) => p.id),
      ["p1", "p2"]
    );
    assert.deepEqual(result.newArrivals, []);
    assert.equal(result.spotlightProduct?.id, "p1");
  });

  it("deduplicates featured products out of new arrivals on small and large catalogs", () => {
    const featured = Array.from({ length: 4 }, (_, i) =>
      makeProduct(`f${i + 1}`, true)
    );
    const newest = [
      makeProduct("f1", true),
      makeProduct("n1"),
      makeProduct("f3", true),
      ...Array.from({ length: 12 }, (_, i) => makeProduct(`n${i + 2}`)),
    ];

    const result = selectHomepageProductSets(featured, newest);
    assert.equal(result.isUsingNewestFallback, false);
    assert.equal(result.primaryProducts.length, 4);
    assert.equal(result.spotlightProduct?.id, "f1");
    assert.equal(result.newArrivals.length, 10);
    assert.ok(!result.newArrivals.some((p) => p.id === "f1" || p.id === "f3"));
    assert.equal(result.newArrivals[0]?.id, "n1");
  });
});

describe("buildMarqueeItems", () => {
  it("returns the curated factual Japaika marquee items without unverified claims", () => {
    const items = buildMarqueeItems();
    assert.equal(items.length, 8);
    assert.equal(items[0], "Japaika Atelier");
    assert.ok(items.includes("Transparent USD Pricing"));
    assert.ok(buildMarqueeItems([], "IN").includes("Transparent GST Pricing"));
    for (const item of items) {
      assert.equal(/certif|authent|lab|insur/i.test(item), false);
    }
  });

  it("avoids duplicating categories already represented in base phrases", () => {
    const items = buildMarqueeItems(["Bracelets", "Rudraksha", "Gemstones"]);
    assert.equal(items.length, 8);
  });

  it("appends distinct trimmed live categories once without duplicates", () => {
    const items = buildMarqueeItems([
      "Bracelets",
      "Puja Kits",
      "  Sphatik  ",
      "sphatik",
      "   ",
    ]);
    assert.equal(items.length, 10);
    assert.equal(items[8], "Puja Kits");
    assert.equal(items[9], "Sphatik");
  });
});

describe("getProductCardViewModel", () => {
  it("computes image, sale, GST status, and certificate visibility cleanly for in-stock simple items", () => {
    const product = {
      ...makeProduct("s1"),
      primaryMedia: {
        id: "m1",
        mediaType: "image",
        mediaUrl: "https://res.cloudinary.com/demo/image/upload/v1/stone.webp",
        thumbnailUrl: null,
        mimeType: "image/webp",
        durationSeconds: null,
        altText: "  Blue Sapphire  ",
        isPrimary: true,
        sortOrder: 0,
      },
      pricing: {
        price: "3499.00",
        salePrice: "2499.00",
        effectivePrice: "2499.00",
        minPrice: "2499.00",
        maxPrice: "2499.00",
        discountPercent: 29,
        taxInclusive: true,
        taxLabel: "GST",
        taxRate: "3.00",
      },
    };

    const vm = getProductCardViewModel(product);
    assert.equal(vm.isOutOfStock, false);
    assert.equal(vm.hasSale, true);
    assert.equal(vm.hasPriceRange, false);
    assert.equal(
      vm.imageUrl,
      "https://res.cloudinary.com/demo/image/upload/v1/stone.webp"
    );
    assert.equal(vm.imageAlt, "Blue Sapphire");
    assert.equal(vm.showCertificateBadge, true);
    assert.equal(vm.statusNote, "Inclusive of GST");
    assert.equal(vm.actionLabel, "Explore Piece");
  });

  it("hides certificate badge when out of stock and uses video thumbnail for video primary media", () => {
    const product = {
      ...makeProduct("v1"),
      productType: "variant",
      primaryMedia: {
        id: "m2",
        mediaType: "video",
        mediaUrl: "https://res.cloudinary.com/demo/video/upload/v1/mala.mp4",
        thumbnailUrl:
          "https://res.cloudinary.com/demo/image/upload/v1/mala-thumb.jpg",
        mimeType: "video/mp4",
        durationSeconds: 10,
        altText: null,
        isPrimary: true,
        sortOrder: 0,
      },
      pricing: {
        price: "999.00",
        salePrice: null,
        effectivePrice: "999.00",
        minPrice: "999.00",
        maxPrice: "1499.00",
        discountPercent: 0,
        taxInclusive: true,
        taxLabel: "GST",
        taxRate: "5.00",
      },
      availability: {
        inStock: false,
        isOutOfStock: true,
        isPurchasable: false,
        totalStock: 0,
        variantCount: 2,
      },
    };

    const vm = getProductCardViewModel(product);
    assert.equal(vm.isOutOfStock, true);
    assert.equal(vm.hasSale, false);
    assert.equal(vm.hasPriceRange, true);
    assert.equal(
      vm.imageUrl,
      "https://res.cloudinary.com/demo/image/upload/v1/mala-thumb.jpg"
    );
    assert.equal(vm.imageAlt, "Product v1");
    assert.equal(vm.showCertificateBadge, false);
    assert.equal(vm.statusNote, "Currently unavailable");
    assert.equal(vm.actionLabel, "View Details");
  });

  it("uses Select Option action for in-stock variant products", () => {
    const product = {
      ...makeProduct("var1"),
      productType: "variant",
      pricing: {
        price: "1000.00",
        salePrice: null,
        effectivePrice: "1000.00",
        minPrice: "1000.00",
        maxPrice: "1500.00",
        discountPercent: 0,
        taxInclusive: false,
        taxLabel: "Sales Tax",
        taxRate: "8.25",
      },
    };

    const vm = getProductCardViewModel(product);
    assert.equal(vm.hasPriceRange, true);
    assert.equal(vm.statusNote, "Ready to dispatch");
    assert.equal(vm.actionLabel, "Select Option");
    assert.equal(vm.showBestSellerBadge, false);
  });

  it("prioritizes Out of Stock > Sale > Best Seller for product card badges", () => {
    const bestSeller = { ...makeProduct("bs1"), isBestSeller: true };
    assert.equal(getProductCardViewModel(bestSeller).showBestSellerBadge, true);

    const bestSellerOnSale = {
      ...bestSeller,
      pricing: {
        ...bestSeller.pricing,
        salePrice: "8000.00",
        effectivePrice: "8000.00",
        discountPercent: 20,
      },
    };
    assert.equal(
      getProductCardViewModel(bestSellerOnSale).showBestSellerBadge,
      false
    );
  });
});

describe("selectNewArrivalsForHomepage & selectEditorialSpotlightProduct", () => {
  it("prioritizes distinct new arrivals while preserving visibility on compact catalogs", () => {
    const featured = [makeProduct("f1", true), makeProduct("f2", true)];
    const bestSellers = [makeProduct("b1")];
    const newest = [makeProduct("n1"), makeProduct("f1", true), makeProduct("n2")];

    const distinctSmall = selectNewArrivalsForHomepage(
      newest,
      featured,
      bestSellers,
      10
    );
    assert.deepEqual(
      distinctSmall.map((p) => p.id),
      ["n1", "n2", "f1"]
    );

    const largeNewest = [
      makeProduct("n1"),
      makeProduct("n2"),
      makeProduct("f1", true),
      makeProduct("n3"),
      makeProduct("n4"),
      makeProduct("n5"),
    ];
    const distinctLarge = selectNewArrivalsForHomepage(
      largeNewest,
      featured,
      bestSellers,
      10
    );
    assert.deepEqual(
      distinctLarge.map((p) => p.id),
      ["n1", "n2", "n3", "n4", "n5"]
    );
  });

  it("picks certified in-stock best sellers first for spotlight fallback", () => {
    const uncertifiedBest = {
      ...makeProduct("b-uncert"),
      isBestSeller: true,
      hasCertificate: false,
    };
    const certifiedBest = {
      ...makeProduct("b-cert"),
      isBestSeller: true,
      hasCertificate: true,
    };
    const featured = [makeProduct("f1", true)];

    assert.equal(
      selectEditorialSpotlightProduct(
        [uncertifiedBest, certifiedBest],
        featured,
        []
      )?.id,
      "b-cert"
    );
    assert.equal(selectEditorialSpotlightProduct([], [], []), null);
  });
});
