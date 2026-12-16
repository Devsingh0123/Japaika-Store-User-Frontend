import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractProductSectionsExcerpt,
  formatMediaDuration,
  getOptionValueAvailability,
  getStockStatusSummary,
  getVariantPricingSummary,
  prepareProductSectionHtml,
  resolveInitialVariant,
  selectRelatedProducts,
  selectVariantForOptionChange,
  stripTrailingBrandTitle,
} from "../src/lib/product-detail.ts";
import { extractPlainTextExcerpt } from "../src/lib/rich-text.ts";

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

describe("dynamic product detail sections & metadata helpers", () => {
  it("sanitizes rich-text HTML, demotes headings to h4+, and wraps tables for responsive scroll", () => {
    const dirtyHtml = [
      '<h1>Gemstone Overview</h1>',
      '<p onclick="alert(1)">Authentic <strong>royal blue</strong> sapphire.</p>',
      '<script>alert("xss")</script>',
      '<a href="javascript:alert(1)">Bad link</a>',
      '<a href="https://japaika.com/guide">Read Guide</a>',
      '<table><thead><tr><th colspan="2">Specs</th></tr></thead><tbody><tr><td>Origin</td><td>Ceylon</td></tr></tbody></table>',
    ].join("");

    const clean = prepareProductSectionHtml(dirtyHtml);
    assert.ok(clean.includes("<h4>Gemstone Overview</h4>"));
    assert.ok(!clean.includes("<h1>"));
    assert.ok(!clean.includes("<script"));
    assert.ok(!clean.includes("onclick"));
    assert.ok(!clean.includes("javascript:"));
    assert.ok(
      clean.includes(
        '<a href="https://japaika.com/guide" target="_blank" rel="noopener noreferrer">Read Guide</a>'
      )
    );
    assert.ok(clean.includes('<div class="rich-text-table-wrap"><table>'));
    assert.ok(clean.includes('<th colspan="2">Specs</th>'));
    assert.ok(clean.includes("</table></div>"));
  });

  it("extracts ordered plain-text excerpts from dynamic HTML sections", () => {
    const excerpt = extractProductSectionsExcerpt(
      [
        {
          id: "s-1",
          heading: "Overview",
          content: "<p>Authentic <strong>Ceylon</strong> sapphire.</p>",
        },
        {
          id: "s-2",
          heading: "Care",
          content: "<ul><li>Clean gently with a soft cloth.</li></ul>",
        },
      ],
      65
    );

    assert.equal(excerpt, "Authentic Ceylon sapphire. Clean gently with a soft cloth.");
    assert.equal(extractPlainTextExcerpt("<p>Hello <b>world</b> &amp; friends</p>", 100), "Hello world & friends");
  });

  it("strips duplicate trailing brand suffix from SEO titles", () => {
    assert.equal(
      stripTrailingBrandTitle("7 Mukhi Rudraksha Bracelet | Japaika", "Fallback"),
      "7 Mukhi Rudraksha Bracelet"
    );
    assert.equal(stripTrailingBrandTitle(null, "Fallback"), "Fallback");
  });
});

describe("media & related product helpers", () => {
  it("formats media durations and selects related items cleanly", () => {
    assert.equal(formatMediaDuration(12.5), "0:13");
    assert.equal(formatMediaDuration(75), "1:15");
    assert.equal(formatMediaDuration(0), null);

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
