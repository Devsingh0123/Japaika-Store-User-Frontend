import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatPrice } from "../src/lib/format.ts";
import {
  getCurrencyForCountry,
  getMarketPricingCopy,
  localizePath,
  parseCountryParam,
  resolveMarketCountry,
  stripCountryPrefix,
} from "../src/lib/market.ts";

describe("market URL and preference helpers", () => {
  it("parses valid country segments strictly and defaults preferences to United States", () => {
    assert.equal(parseCountryParam("in"), "IN");
    assert.equal(parseCountryParam("US"), "US");
    assert.equal(parseCountryParam("fr"), null);
    assert.equal(parseCountryParam(""), null);
    assert.equal(parseCountryParam(null), null);

    assert.equal(resolveMarketCountry("us"), "US");
    assert.equal(resolveMarketCountry("IN"), "IN");
    assert.equal(resolveMarketCountry("unknown"), "US");
    assert.equal(resolveMarketCountry(undefined), "US");

    assert.equal(getCurrencyForCountry("IN"), "INR");
    assert.equal(getCurrencyForCountry("US"), "USD");
  });

  it("localizes and strips /in and /us route prefixes cleanly", () => {
    assert.equal(localizePath("/", "IN"), "/in");
    assert.equal(localizePath("/", "US"), "/us");
    assert.equal(localizePath("/products", "US"), "/us/products");
    assert.equal(localizePath("/in/products?sort=price_asc", "US"), "/us/products?sort=price_asc");
    assert.equal(localizePath("/#collections", "US"), "/us#collections");
    assert.equal(localizePath("#japaika-standard", "US"), "#japaika-standard");
    assert.equal(localizePath("https://example.com", "US"), "https://example.com");
    assert.equal(localizePath("mailto:support@japaika.com", "IN"), "mailto:support@japaika.com");

    assert.equal(stripCountryPrefix("/in"), "/");
    assert.equal(stripCountryPrefix("/us"), "/");
    assert.equal(stripCountryPrefix("/us/products/rudraksha"), "/products/rudraksha");
    assert.equal(stripCountryPrefix("/products"), "/products");
  });

  it("provides market-accurate pricing copy without GST claims for USA", () => {
    assert.match(getMarketPricingCopy("IN").announcement, /GST-Inclusive/i);
    assert.doesNotMatch(getMarketPricingCopy("US").announcement, /GST/i);
    assert.match(getMarketPricingCopy("US").announcement, /USD/i);
  });
});

describe("formatPrice", () => {
  it("formats INR and USD whole and fractional values cleanly", () => {
    assert.equal(formatPrice(1499, "INR"), "₹1,499");
    assert.equal(formatPrice("18000.00", "INR"), "₹18,000");
    assert.equal(formatPrice("1499.50", "INR"), "₹1,499.50");
    assert.equal(formatPrice(49, "USD"), "$49");
    assert.equal(formatPrice("49.50", "USD"), "$49.50");
    assert.equal(formatPrice("1250.00", "USD"), "$1,250");
    assert.equal(formatPrice("invalid", "USD"), "$0");
    assert.equal(formatPrice("invalid", "INR"), "₹0");
  });
});
