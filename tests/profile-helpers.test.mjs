import { describe, it } from "node:test";
import assert from "node:assert/strict";
import "./register-ts.mjs";

const {
  formatAddressRegionLine,
  isValidPhoneNumber,
  parseFormApiError,
  validateAddressForm,
  validatePostalCode,
  validateProfileForm,
} = await import("@/lib/profile-helpers");

describe("isValidPhoneNumber", () => {
  it("accepts valid 10 to 15 digit IN/US phone numbers and rejects invalid formats", () => {
    assert.equal(isValidPhoneNumber("+91 98765 43210"), true);
    assert.equal(isValidPhoneNumber("9876543210"), true);
    assert.equal(isValidPhoneNumber("+1 (415) 555-0199"), true);
    assert.equal(isValidPhoneNumber("12345"), false);
    assert.equal(isValidPhoneNumber("0000000000"), false);
    assert.equal(isValidPhoneNumber("abc-123-4567"), false);
    assert.equal(isValidPhoneNumber(""), false);
  });
});

describe("validatePostalCode", () => {
  it("validates 6-digit Indian PIN codes and rejects leading zero or wrong lengths", () => {
    assert.deepEqual(validatePostalCode("IN", "560038"), {
      isValid: true,
      normalizedLookupCode: "560038",
      error: null,
    });
    assert.equal(validatePostalCode("IN", "060038").isValid, false);
    assert.equal(validatePostalCode("IN", "56003").isValid, false);
    assert.equal(validatePostalCode("IN", "56003A").isValid, false);
  });

  it("validates US 5-digit ZIP & ZIP+4 and normalizes lookup code to 5 digits", () => {
    assert.deepEqual(validatePostalCode("US", "10001"), {
      isValid: true,
      normalizedLookupCode: "10001",
      error: null,
    });
    assert.deepEqual(validatePostalCode("US", "94107-1234"), {
      isValid: true,
      normalizedLookupCode: "94107",
      error: null,
    });
    assert.equal(validatePostalCode("US", "9410").isValid, false);
    assert.equal(validatePostalCode("US", "94107-12").isValid, false);
  });
});

describe("validateProfileForm & validateAddressForm", () => {
  it("validates profile name and optional phone cleanly", () => {
    assert.deepEqual(
      validateProfileForm({ fullName: "Ananya Sharma", phone: "+91 98765 43210" }),
      {}
    );
    // Clearing optional phone is valid
    assert.deepEqual(validateProfileForm({ fullName: "Ananya", phone: "" }), {});
    assert.ok(validateProfileForm({ fullName: "A", phone: "" }).fullName);
    assert.ok(validateProfileForm({ fullName: "Ananya", phone: "123" }).phone);
  });

  it("validates required address fields and country-specific postal rules", () => {
    const valid = validateAddressForm({
      label: "home",
      fullName: "Ananya Sharma",
      phone: "+919876543210",
      addressLine1: "Flat 402, Lotus Residency",
      addressLine2: "Indiranagar",
      landmark: "Near Metro",
      city: "Bengaluru",
      district: "Bengaluru Urban",
      state: "Karnataka",
      postalCode: "560038",
      country: "IN",
      isDefault: true,
    });
    assert.deepEqual(valid, {});

    const invalid = validateAddressForm({
      label: "work",
      fullName: "A",
      phone: "123",
      addressLine1: "12",
      addressLine2: "",
      landmark: "",
      city: "",
      district: "",
      state: "",
      postalCode: "999",
      country: "US",
      isDefault: false,
    });
    assert.ok(invalid.fullName);
    assert.ok(invalid.phone);
    assert.ok(invalid.addressLine1);
    assert.ok(invalid.city);
    assert.ok(invalid.state);
    assert.ok(invalid.postalCode);
  });
});

describe("parseFormApiError & formatAddressRegionLine", () => {
  it("maps VALIDATION_ERROR details to fieldErrors and handles ADDRESS_LIMIT_REACHED", () => {
    const validationErr = parseFormApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Validation failed",
      details: [
        { field: "postalCode", message: "Invalid PIN code" },
        { field: "phone", message: "Invalid phone" },
      ],
    });
    assert.deepEqual(validationErr.fieldErrors, {
      postalCode: "Invalid PIN code",
      phone: "Invalid phone",
    });
    assert.equal(validationErr.formError, null);

    const limitErr = parseFormApiError({
      status: 400,
      code: "ADDRESS_LIMIT_REACHED",
      message: "Maximum 20 addresses allowed.",
    });
    assert.equal(limitErr.code, "ADDRESS_LIMIT_REACHED");
    assert.equal(limitErr.formError, "Maximum 20 addresses allowed.");
  });

  it("formats IN and US region lines cleanly without repeating city as district", () => {
    assert.equal(
      formatAddressRegionLine({
        city: "Bengaluru",
        district: "Bengaluru Urban",
        state: "Karnataka",
        postalCode: "560038",
        country: "IN",
      }),
      "Bengaluru, Bengaluru Urban, Karnataka — 560038"
    );
    assert.equal(
      formatAddressRegionLine({
        city: "San Francisco",
        district: "San Francisco",
        state: "California",
        postalCode: "94107",
        country: "US",
      }),
      "San Francisco, California 94107"
    );
  });
});
