import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatLegalDate,
  normalizeLegalSlug,
  prepareLegalHtml,
  sanitizeLegalHtml,
  sanitizeSafeHref,
} from "../src/lib/legal.ts";

describe("normalizeLegalSlug", () => {
  it("normalizes valid slugs cleanly and rejects malformed or oversized inputs", () => {
    assert.equal(normalizeLegalSlug("  Privacy-Policy "), "privacy-policy");
    assert.equal(normalizeLegalSlug("shipping_bad"), null);
    assert.equal(normalizeLegalSlug("../etc/passwd"), null);
    assert.equal(normalizeLegalSlug("a".repeat(151)), null);
    assert.equal(normalizeLegalSlug(""), null);
  });
});

describe("sanitizeSafeHref", () => {
  it("allows safe protocols and rejects script/data protocols including entity-encoded vectors", () => {
    assert.deepEqual(sanitizeSafeHref("/in/products"), {
      href: "/in/products",
      isExternalHttp: false,
    });
    assert.deepEqual(sanitizeSafeHref("#section-one"), {
      href: "#section-one",
      isExternalHttp: false,
    });
    assert.deepEqual(sanitizeSafeHref("https://japaika.com/docs"), {
      href: "https://japaika.com/docs",
      isExternalHttp: true,
    });
    assert.deepEqual(sanitizeSafeHref("mailto:support@japaika.com"), {
      href: "mailto:support@japaika.com",
      isExternalHttp: false,
    });
    assert.equal(sanitizeSafeHref("javascript:alert(1)"), null);
    assert.equal(sanitizeSafeHref("jav&#x09;ascript:alert(1)"), null);
    assert.equal(sanitizeSafeHref("vbscript:msgbox(1)"), null);
    assert.equal(sanitizeSafeHref("data:text/html,<script>alert(1)</script>"), null);
    assert.equal(sanitizeSafeHref("//evil.example.com"), null);
  });
});

describe("sanitizeLegalHtml & prepareLegalHtml", () => {
  it("strips dangerous tags, event handlers, comments, and unsafe links while preserving allowed markup", () => {
    const dirty = `
      <!-- hidden note -->
      <script>alert("xss")</script>
      <p style="color:red" onclick="evil()">Read <strong data-x="1">our terms</strong> and <img src="x" onerror="alert(1)"> carefully.</p>
      <svg onload="alert(1)"><circle /></svg>
      <a href="jav&#x09;ascript:alert(1)">Bad Link</a>
      <a href="https://example.com/policy">External Policy</a>
      <a href="mailto:support@japaika.com">Support</a>
      <table><thead><tr><th colspan="2" onclick="x()">Header</th></tr></thead><tbody><tr><td>Cell</td><td rowspan="25">Wide</td></tr></tbody></table>
    `;

    const clean = sanitizeLegalHtml(dirty);
    assert.doesNotMatch(clean, /<script|<svg|<img|onclick|style=|data-x|javascript:|<!--/i);
    assert.match(clean, /<p>Read <strong>our terms<\/strong> and\s+carefully\.<\/p>/);
    assert.match(clean, /<a>Bad Link<\/a>/);
    assert.match(
      clean,
      /<a href="https:\/\/example\.com\/policy" target="_blank" rel="noopener noreferrer">External Policy<\/a>/
    );
    assert.match(clean, /<a href="mailto:support@japaika\.com">Support<\/a>/);
    assert.match(clean, /<th colspan="2">Header<\/th>/);
    assert.match(clean, /<td>Wide<\/td>/);
  });

  it("removes duplicate leading H1/H2 matching title and demotes remaining H1 tags", () => {
    const withH1 = `
      <h1>Privacy Policy</h1>
      <p>Intro copy.</p>
      <h1>Data Collection</h1>
    `;
    const preparedH1 = prepareLegalHtml(withH1, "privacy policy");
    assert.doesNotMatch(preparedH1, /<h1\b/i);
    assert.equal(preparedH1, "<p>Intro copy.</p>\n      <h2>Data Collection</h2>");

    const withH2 = prepareLegalHtml("<h2>Refund Policy</h2><p>Details.</p>", "refund policy");
    assert.equal(withH2, "<p>Details.</p>");
  });
});

describe("formatLegalDate", () => {
  it("formats ISO dates deterministically by market locale and handles invalid inputs cleanly", () => {
    assert.equal(formatLegalDate("2026-12-01T06:00:00.000Z", "US"), "December 1, 2026");
    assert.equal(formatLegalDate("2026-12-01T06:00:00.000Z", "IN"), "1 December 2026");
    assert.equal(formatLegalDate("not-a-date", "IN"), null);
    assert.equal(formatLegalDate(null, "US"), null);
  });
});
