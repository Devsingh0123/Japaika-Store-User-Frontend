import type { ApiErrorDetail } from "../types/api";
import type { AddressLabel, CustomerAddress } from "../types/profile";
import type { MarketCountry } from "./market";

export const MAX_ADDRESSES_PER_USER = 20;
export const ADDRESS_LABELS: readonly AddressLabel[] = ["home", "work", "other"];

const PHONE_REGEX = /^\+?[1-9]\d{9,14}$/;
const IN_POSTAL_REGEX = /^[1-9][0-9]{5}$/;
const US_POSTAL_REGEX = /^\d{5}(?:-\d{4})?$/;

export interface PostalValidationResult {
  isValid: boolean;
  normalizedLookupCode: string;
  error: string | null;
}

export interface AddressFormValues {
  label: AddressLabel;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  city: string;
  district: string;
  state: string;
  postalCode: string;
  country: MarketCountry;
  isDefault: boolean;
}

export interface ParsedFormApiError {
  fieldErrors: Record<string, string>;
  formError: string | null;
  code: string | null;
}

/**
 * Mirrors `user-backend/services/profile.service.js` phone validation:
 * 10 to 15 digits after stripping spaces, hyphens, and parentheses (max 20 raw chars).
 */
export function isValidPhoneNumber(phone: string | null | undefined): boolean {
  if (!phone || typeof phone !== "string") {
    return false;
  }
  const trimmed = phone.trim();
  if (!trimmed || trimmed.length > 20) {
    return false;
  }
  const digitsOnly = trimmed.replace(/[\s\-()]/g, "");
  return PHONE_REGEX.test(digitsOnly);
}

/**
 * Mirrors `user-backend/models/userAddress.model.js` country-specific PIN/ZIP validation.
 */
export function validatePostalCode(
  country: MarketCountry,
  postalCode: string
): PostalValidationResult {
  const trimmed = postalCode.trim();
  if (!trimmed) {
    return {
      isValid: false,
      normalizedLookupCode: "",
      error:
        country === "IN"
          ? "Please enter a 6-digit Indian PIN code."
          : "Please enter a valid US ZIP code.",
    };
  }

  if (country === "IN") {
    if (!IN_POSTAL_REGEX.test(trimmed)) {
      return {
        isValid: false,
        normalizedLookupCode: "",
        error: "Indian PIN code must be a valid 6-digit number (e.g., 560038).",
      };
    }
    return { isValid: true, normalizedLookupCode: trimmed, error: null };
  }

  if (!US_POSTAL_REGEX.test(trimmed)) {
    return {
      isValid: false,
      normalizedLookupCode: "",
      error: "US ZIP code must be 5 digits or ZIP+4 (e.g., 10001 or 94107-1234).",
    };
  }

  return {
    isValid: true,
    normalizedLookupCode: trimmed.slice(0, 5),
    error: null,
  };
}

export function validateProfileForm(values: {
  fullName: string;
  phone: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = values.fullName.trim();
  const phone = values.phone.trim();

  if (name.length > 0 && name.length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  } else if (name.length > 120) {
    errors.fullName = "Full name cannot exceed 120 characters.";
  }

  if (phone.length > 0 && !isValidPhoneNumber(phone)) {
    errors.phone = "Please provide a valid 10 to 15 digit phone number.";
  }

  return errors;
}

export function validateAddressForm(
  values: AddressFormValues
): Record<string, string> {
  const errors: Record<string, string> = {};

  const fullName = values.fullName.trim();
  if (!fullName) {
    errors.fullName = "Recipient full name is required.";
  } else if (fullName.length < 2) {
    errors.fullName = "Full name must be at least 2 characters.";
  } else if (fullName.length > 120) {
    errors.fullName = "Full name cannot exceed 120 characters.";
  }

  const phone = values.phone.trim();
  if (!phone) {
    errors.phone = "Phone number is required for delivery coordination.";
  } else if (!isValidPhoneNumber(phone)) {
    errors.phone = "Please provide a valid 10 to 15 digit phone number.";
  }

  const postalCheck = validatePostalCode(values.country, values.postalCode);
  if (!postalCheck.isValid && postalCheck.error) {
    errors.postalCode = postalCheck.error;
  }

  const line1 = values.addressLine1.trim();
  if (!line1) {
    errors.addressLine1 = "Address line 1 is required.";
  } else if (line1.length < 3) {
    errors.addressLine1 = "Address line 1 must be at least 3 characters.";
  } else if (line1.length > 200) {
    errors.addressLine1 = "Address line 1 cannot exceed 200 characters.";
  }

  if (values.addressLine2.trim().length > 200) {
    errors.addressLine2 = "Address line 2 cannot exceed 200 characters.";
  }

  if (values.landmark.trim().length > 160) {
    errors.landmark = "Landmark cannot exceed 160 characters.";
  }

  const city = values.city.trim();
  if (!city) {
    errors.city = "City is required.";
  } else if (city.length > 100) {
    errors.city = "City cannot exceed 100 characters.";
  }

  if (values.district.trim().length > 100) {
    errors.district = "District cannot exceed 100 characters.";
  }

  const state = values.state.trim();
  if (!state) {
    errors.state = "State is required.";
  } else if (state.length > 100) {
    errors.state = "State cannot exceed 100 characters.";
  }

  return errors;
}

interface ErrorLike {
  status?: number;
  code?: string;
  message?: string;
  details?: ApiErrorDetail[];
}

export function parseFormApiError(error: unknown): ParsedFormApiError {
  const err = error as ErrorLike | null | undefined;
  const fieldErrors: Record<string, string> = {};

  if (Array.isArray(err?.details)) {
    for (const detail of err.details) {
      if (detail?.field && detail?.message && !fieldErrors[detail.field]) {
        fieldErrors[detail.field] = detail.message;
      }
    }
  }

  const code = typeof err?.code === "string" ? err.code : null;
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  if (code === "ADDRESS_LIMIT_REACHED") {
    return {
      fieldErrors,
      formError:
        err?.message ||
        `You can save up to ${MAX_ADDRESSES_PER_USER} active addresses. Please remove an existing address first.`,
      code,
    };
  }

  if (code === "ADDRESS_NOT_FOUND") {
    return {
      fieldErrors,
      formError:
        err?.message || "This address could not be found or was already removed.",
      code,
    };
  }

  return {
    fieldErrors,
    formError: hasFieldErrors
      ? null
      : err?.message || "Something went wrong. Please try again.",
    code,
  };
}

export function getAddressLabelDisplay(label: AddressLabel): string {
  switch (label) {
    case "home":
      return "Home";
    case "work":
      return "Work";
    case "other":
      return "Other";
  }
}

export function formatAddressRegionLine(
  address: Pick<
    CustomerAddress,
    "city" | "district" | "state" | "postalCode" | "country"
  >
): string {
  const locationParts = [address.city.trim()];
  const district = address.district?.trim();
  if (district && district.toLowerCase() !== address.city.trim().toLowerCase()) {
    locationParts.push(district);
  }
  locationParts.push(address.state.trim());

  const regionText = locationParts.filter(Boolean).join(", ");
  return address.country === "IN"
    ? `${regionText} — ${address.postalCode}`
    : `${regionText} ${address.postalCode}`;
}
