import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildLoginHref,
  formatCountdown,
  getCustomerInitials,
  normalizeAuthEmail,
  parseAuthError,
  resolveSafeRedirectPath,
  sanitizeOtpInput,
  validateEmailInput,
} from "../src/lib/auth-helpers.ts";

describe("email and OTP sanitization & validation", () => {
  it("normalizes and validates customer email addresses", () => {
    assert.equal(normalizeAuthEmail("  Ananya@Example.COM  "), "ananya@example.com");
    assert.equal(validateEmailInput(""), "Please enter your email address.");
    assert.equal(
      validateEmailInput("not-an-email"),
      "Please provide a valid email address."
    );
    assert.equal(validateEmailInput(`${"a".repeat(250)}@x.com`), "Email address must not exceed 255 characters.");
    assert.equal(validateEmailInput("ananya@example.com"), null);
  });

  it("strips non-digit characters and clamps OTPs to 6 digits", () => {
    assert.equal(sanitizeOtpInput("12-34 5678"), "123456");
    assert.equal(sanitizeOtpInput("abc42"), "42");
  });
});

describe("resolveSafeRedirectPath & buildLoginHref", () => {
  it("allows safe relative storefront paths and rejects open redirects or auth loops", () => {
    assert.equal(
      resolveSafeRedirectPath("/products/7-mukhi-rudraksha-bracelet?variant=1#top"),
      "/products/7-mukhi-rudraksha-bracelet?variant=1#top"
    );
    assert.equal(
      resolveSafeRedirectPath("/categories/rudraksha"),
      "/categories/rudraksha"
    );

    assert.equal(resolveSafeRedirectPath("https://evil.com"), "/account");
    assert.equal(resolveSafeRedirectPath("//evil.com/phish"), "/account");
    assert.equal(resolveSafeRedirectPath("/\\evil.com"), "/account");
    assert.equal(resolveSafeRedirectPath("javascript:alert(1)"), "/account");
    assert.equal(resolveSafeRedirectPath("/login?next=/products"), "/account");
    assert.equal(resolveSafeRedirectPath("/login/verify"), "/account");
    assert.equal(resolveSafeRedirectPath(null), "/account");
  });

  it("constructs unified /login URLs while preserving intended paths and omitting root/login paths", () => {
    assert.equal(
      buildLoginHref("/products/7-mukhi-rudraksha-bracelet"),
      "/login?next=%2Fproducts%2F7-mukhi-rudraksha-bracelet"
    );
    assert.equal(
      buildLoginHref("/categories/gemstones?sort=price_asc"),
      "/login?next=%2Fcategories%2Fgemstones%3Fsort%3Dprice_asc"
    );
    assert.equal(buildLoginHref("/"), "/login");
    assert.equal(buildLoginHref("/login"), "/login");
  });
});

describe("formatCountdown & customer display helpers", () => {
  it("formats countdown seconds cleanly and derives customer initials", () => {
    assert.equal(formatCountdown(60), "1:00");
    assert.equal(formatCountdown(5), "0:05");
    assert.equal(formatCountdown(-3), "0:00");

    assert.equal(
      getCustomerInitials({ fullName: "Ananya Sharma", email: "a@x.com" }),
      "AS"
    );
    assert.equal(
      getCustomerInitials({ fullName: null, email: "neelam@example.com" }),
      "NE"
    );
  });
});

describe("parseAuthError", () => {
  it("maps backend error codes, details, and flags cleanly", () => {
    const invalidOtp = parseAuthError({
      status: 401,
      code: "INVALID_OTP",
      message: "Invalid verification code.",
      details: [{ remainingAttempts: 4 }],
    });
    assert.equal(invalidOtp.field, "otp");
    assert.equal(invalidOtp.message, "Invalid verification code. 4 attempts remaining.");

    const lastAttempt = parseAuthError({
      status: 401,
      code: "INVALID_OTP",
      message: "Invalid verification code.",
      details: [{ remainingAttempts: 1 }],
    });
    assert.equal(lastAttempt.message, "Invalid verification code. 1 attempt remaining.");

    const maxAttempts = parseAuthError({
      status: 401,
      code: "OTP_MAX_ATTEMPTS_EXCEEDED",
      message: "Maximum verification attempts exceeded. Please request a new code.",
    });
    assert.equal(maxAttempts.field, "otp");
    assert.equal(maxAttempts.shouldResetOtp, true);

    const cooldown = parseAuthError({
      status: 429,
      code: "OTP_COOLDOWN_ACTIVE",
      message: "Please wait 42 seconds before requesting another verification code.",
      details: [{ field: "retryAfterSeconds", retryAfterSeconds: 42 }],
    });
    assert.equal(cooldown.field, "form");
    assert.equal(cooldown.retryAfterSeconds, 42);

    const suspended = parseAuthError({
      status: 403,
      code: "ACCOUNT_SUSPENDED",
      message: "Your account has been suspended. Please contact support.",
    });
    assert.equal(suspended.isSuspended, true);

    const fieldValidation = parseAuthError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Invalid input.",
      details: [{ field: "email", message: "Please provide a valid email address." }],
    });
    assert.equal(fieldValidation.field, "email");
    assert.equal(fieldValidation.message, "Please provide a valid email address.");
  });
});
