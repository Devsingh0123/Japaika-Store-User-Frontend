import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildProductInquiryMailto,
  extractPlainTextExcerpt,
  formatMediaDuration,
  formatShippingDimensions,
  getOptionValueAvailability,
  getStockStatusSummary,
  getVariantPricingSummary,
  parseProductDescriptionBlocks,
  resolveInitialVariant,
  selectRelatedProducts,
  selectVariantForOptionChange,
  stripTrailingBrandTitle,
} from "../src/lib/product-detail.ts";

const sampleVariants = [
  {
    id: "v-5r-silver",
    sku: "SKU-5R-SLV",
    title: "5 Ratti / Silver",
    optionValues: { Weight: "5 Ratti", Setting: "Silver" },
    price: "20000.00",
    salePrice: "18000.00",
    effectivePrice: "18000.00",
    discountPercent: 10,
    stockQuantity: 3,
    inStock: true,
    isLowStock: true,
    isOutOfStock: false,
    isPurchasable: true,
    isDefault: true,
    sortOrder: 0,
  },
  {
    id: "v-7r-silver",
    sku: "SKU-7R-SLV",
    title: "7 Ratti / Silver",
    optionValues: { Weight: "7 Ratti", Setting: "Silver" },
    price: "28000.00",
    salePrice: null,
    effectivePrice: "28000.00",
    discountPercent: 0,
    stockQuantity: 0,
    inStock: false,
    isLowStock: false,
    isOutOfStock: true,
    isPurchasable: false,
    isDefault: false,
    sortOrder: 1,
  },
  {
    id: "v-7r-gold",
    sku: "SKU-7R-GLD",
    title: "7 Ratti / Gold",
    optionValues: { Weight: "7 Ratti", Setting: "Gold" },
    price: "42000.00",
    salePrice: "39900.00",
    effectivePrice: "39900.00",
    discountPercent: 5,
    stockQuantity: 6,
    inStock: true,
    isLowStock: false,
    isOutOfStock: false,
    isPurchasable: true,
    isDefault: false,
    sortOrder: 2,
  },
];

describe("resolveInitialVariant", () => {
  it("prioritizes requested ?variant= id when valid, otherwise falls back to defaultVariantId", () => {
    const product = {
      defaultVariantId: "v-5r-silver",
      variants: sampleVariants,
    };

    assert.equal(resolveInitialVariant(product, "v-7r-gold")?.id, "v-7r-gold");
    assert.equal(
      resolveInitialVariant(product, "non-existent")?.id,
      "v-5r-silver"
    );
    assert.equal(resolveInitialVariant(product, null)?.id, "v-5r-silver");
  });
});

describe("variant option matrix helpers", () => {
  it("switches multi-axis options and gracefully falls back when an exact pair does not exist", () => {
    const optionNames = ["Weight", "Setting"];
    // Choosing Setting=Gold from Weight=5 Ratti -> Silver falls back cleanly to 7 Ratti / Gold
    const next = selectVariantForOptionChange(
      sampleVariants,
      optionNames,
      { Weight: "5 Ratti", Setting: "Silver" },
      "Setting",
      "Gold"
    );
    assert.equal(next?.id, "v-7r-gold");

    assert.equal(
      getOptionValueAvailability(
        sampleVariants,
        { Weight: "7 Ratti", Setting: "Gold" },
        "Setting",
        "Silver"
      ),
      "out_of_stock"
    );

    assert.equal(
      getOptionValueAvailability(
        sampleVariants,
        { Weight: "7 Ratti", Setting: "Silver" },
        "Setting",
        "Gold"
      ),
      "in_stock"
    );
  });
});

describe("pricing, tax, and stock summaries", () => {
  it("calculates savings and formats zero vs explicit country tax labels and rates accurately", () => {
    const withZeroGst = getVariantPricingSummary(sampleVariants[0], {
      taxInclusive: true,
      label: "GST",
      rate: "0.00",
    });
    assert.equal(withZeroGst.hasSale, true);
    assert.equal(withZeroGst.savingsAmount, 2000);
    assert.equal(withZeroGst.taxLabel, "Inclusive of GST");

    const withThreePercentGst = getVariantPricingSummary(sampleVariants[1], {
      taxInclusive: true,
      label: "GST",
      rate: "3.00",
    });
    assert.equal(withThreePercentGst.hasSale, false);
    assert.equal(withThreePercentGst.savingsAmount, 0);
    assert.equal(withThreePercentGst.taxLabel, "Inclusive of 3% GST");

    const usdVariant = getVariantPricingSummary(
      { ...sampleVariants[0], currency: "USD" },
      { taxInclusive: true, label: "Sales Tax", rate: "8.25" }
    );
    assert.equal(usdVariant.taxLabel, "Inclusive of 8.25% Sales Tax");

    const zeroUsVariant = getVariantPricingSummary(
      { ...sampleVariants[0], currency: "USD" },
      { taxInclusive: true, label: "Sales Tax", rate: "0.00" }
    );
    assert.equal(zeroUsVariant.taxLabel, "Inclusive of Sales Tax");
  });

  it("maps low-stock, in-stock, and out-of-stock states accurately", () => {
    assert.equal(getStockStatusSummary(sampleVariants[0]).tone, "low_stock");
    assert.equal(
      getStockStatusSummary(sampleVariants[0]).label,
      "Only 3 left in stock"
    );
    assert.equal(getStockStatusSummary(sampleVariants[1]).tone, "out_of_stock");
    assert.equal(getStockStatusSummary(sampleVariants[2]).tone, "in_stock");
  });
});

describe("description markdown & metadata helpers", () => {
  it("parses headings, bold runs, paragraphs, and bullet lists cleanly", () => {
    const md = [
      "### Neelam Loose Gemstone",
      "",
      "Classic **royal blue** sapphire.",
      "",
      "**Highlights**",
      "- Oval cut",
      "- Unheated look",
    ].join("\n");

    const blocks = parseProductDescriptionBlocks(md);
    assert.equal(blocks[0]?.type, "heading");
    assert.equal(blocks[1]?.type, "paragraph");
    assert.equal(blocks[2]?.type, "heading");
    assert.equal(blocks[3]?.type, "list");
    assert.equal(blocks[3]?.type === "list" ? blocks[3].items.length : 0, 2);

    const excerpt = extractPlainTextExcerpt(md, 60);
    assert.ok(!excerpt.includes("###"));
    assert.ok(!excerpt.includes("**"));
    assert.ok(excerpt.length <= 61);
  });

  it("strips duplicate trailing brand suffix from SEO titles", () => {
    assert.equal(
      stripTrailingBrandTitle("7 Mukhi Rudraksha Bracelet | Japaika", "Fallback"),
      "7 Mukhi Rudraksha Bracelet"
    );
    assert.equal(stripTrailingBrandTitle(null, "Fallback"), "Fallback");
  });
});

describe("media, shipping, inquiry & related product helpers", () => {
  it("formats media durations, shipping dimensions, inquiry mailto, and related items", () => {
    assert.equal(formatMediaDuration(12.5), "0:13");
    assert.equal(formatMediaDuration(75), "1:15");
    assert.equal(formatMediaDuration(0), null);

    assert.deepEqual(
      formatShippingDimensions({
        weightGrams: 100,
        lengthCm: 3,
        widthCm: 3,
        heightCm: 3,
        notes: "box",
      }),
      {
        weightLabel: "100 g",
        dimensionsLabel: "3 × 3 × 3 cm",
        notes: "box",
      }
    );

    const mailto = buildProductInquiryMailto({
      email: "support@japaika.com",
      productName: "5 Mukhi Rudraksha Mala",
      variantTitle: "Default",
      sku: "JPK-5MUKHI",
      formattedPrice: "₹699",
      productUrl: "http://localhost:3000/products/5-mukhi-rudraksha-mala",
      isOutOfStock: true,
    });
    assert.ok(mailto.startsWith("mailto:support@japaika.com?subject=Restock%20Inquiry"));
    assert.ok(mailto.includes("JPK-5MUKHI"));

    const mkItem = (id) => ({ id });
    const related = selectRelatedProducts(
      "p1",
      [mkItem("p1"), mkItem("p2")],
      [mkItem("p2"), mkItem("p3"), mkItem("p4"), mkItem("p5")],
      4
    );
    assert.deepEqual(
      related.items.map((i) => i.id),
      ["p2", "p3", "p4", "p5"]
    );
    assert.equal(related.isSameCategoryOnly, false);
  });
});
