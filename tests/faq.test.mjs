import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildFaqPageJsonLd,
  isValidFaqId,
  MAX_FAQ_CATEGORY_LENGTH,
  MAX_FAQ_LIMIT,
  MAX_FAQ_SEARCH_LENGTH,
  normalizeFaqsQueryParams,
  prepareFaqAnswerHtml,
} from "../src/lib/faq.ts";

describe("isValidFaqId", () => {
  it("validates UUID v1-v5 identifiers strictly", () => {
    assert.equal(
      isValidFaqId("  550e8400-e29b-41d4-a716-446655440000 "),
      true
    );
    assert.equal(isValidFaqId("not-a-uuid"), false);
    assert.equal(isValidFaqId(""), false);
    assert.equal(isValidFaqId(null), false);
  });
});

describe("normalizeFaqsQueryParams", () => {
  it("clamps limits, trims filters, and omits uncategorized when category is set", () => {
    assert.deepEqual(normalizeFaqsQueryParams(), { limit: 50 });

    assert.deepEqual(
      normalizeFaqsQueryParams({
        category: "  Shipping & Dispatch ",
        uncategorized: true,
        search: "  courier  ",
        limit: 500,
      }),
      {
        category: "Shipping & Dispatch",
        search: "courier",
        limit: MAX_FAQ_LIMIT,
      }
    );

    assert.deepEqual(
      normalizeFaqsQueryParams({
        category: "   ",
        uncategorized: true,
        limit: 0,
      }),
      {
        uncategorized: true,
        limit: 1,
      }
    );

    const longNormalized = normalizeFaqsQueryParams({
      category: "c".repeat(150),
      search: "s".repeat(150),
    });
    assert.equal(longNormalized.category?.length, MAX_FAQ_CATEGORY_LENGTH);
    assert.equal(longNormalized.search?.length, MAX_FAQ_SEARCH_LENGTH);
  });
});

describe("prepareFaqAnswerHtml", () => {
  it("strips unsafe HTML vectors and demotes H1/H2 headings inside FAQ answers", () => {
    const dirty = `
      <h1>Main Title</h1>
      <h2>Subheading</h2>
      <p onclick="alert(1)">Orders dispatch via <strong>insured courier</strong>.</p>
      <script>alert("xss")</script>
      <a href="https://japaika.com/track">Track</a>
      <a href="javascript:alert(1)">Bad</a>
    `;

    const clean = prepareFaqAnswerHtml(dirty);
    assert.doesNotMatch(clean, /<script|onclick|javascript:|<h1\b|<h2\b/i);
    assert.match(clean, /<h3>Main Title<\/h3>/);
    assert.match(clean, /<h4>Subheading<\/h4>/);
    assert.match(clean, /<p>Orders dispatch via <strong>insured courier<\/strong>\.<\/p>/);
    assert.match(
      clean,
      /<a href="https:\/\/japaika\.com\/track" target="_blank" rel="noopener noreferrer">Track<\/a>/
    );
    assert.match(clean, /<a>Bad<\/a>/);
  });
});

describe("buildFaqPageJsonLd", () => {
  it("returns null for empty lists and builds clean plain-text FAQPage schema otherwise", () => {
    assert.equal(buildFaqPageJsonLd([]), null);

    const schema = buildFaqPageJsonLd([
      {
        id: "550e8400-e29b-41d4-a716-446655440000",
        category: "Shipping",
        question: "How fast are orders shipped?",
        answer: "<p>Dispatched within <strong>24–48 hours</strong>.</p>",
        sortOrder: 0,
        publishedAt: "2026-12-01T08:00:00.000Z",
        updatedAt: "2026-12-01T08:00:00.000Z",
      },
    ]);

    assert.deepEqual(schema, {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "How fast are orders shipped?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Dispatched within 24–48 hours.",
          },
        },
      ],
    });
  });
});
