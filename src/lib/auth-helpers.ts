import type { ApiErrorDetail } from "../types/api";
import type { CustomerUser } from "../types/auth";
import {
  DEFAULT_COUNTRY,
  localizePath,
  stripCountryPrefix,
  type MarketCountry,
} from "./market";

export const AUTH_SESSION_HINT_KEY = "japaika_session_hint";
export const OTP_LENGTH = 6;
export const DEFAULT_OTP_EXPIRY_SECONDS = 600;
export const DEFAULT_OTP_COOLDOWN_SECONDS = 60;

const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ParsedAuthError {
  field: "email" | "otp" | "form";
  message: string;
  retryAfterSeconds: number | null;
  isSuspended: boolean;
  shouldResetOtp: boolean;
}

export function normalizeAuthEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Mirrors `user-backend/routes/auth.routes.js` email validation rules.
 */
export function validateEmailInput(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return "Please enter your email address.";
  }
  if (trimmed.length > 255) {
    return "Email address must not exceed 255 characters.";
  }
  if (!EMAIL_FORMAT_REGEX.test(trimmed)) {
    return "Please provide a valid email address.";
  }
  return null;
}

/**
 * Strips non-digit characters and clamps OTP strings to 6 digits.
 */
export function sanitizeOtpInput(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, OTP_LENGTH);
}

/**
 * Validates `?next=` post-login redirect destinations against open redirects,
 * protocol-relative URLs, backslashes, and auth-page redirect loops.
 */
export function resolveSafeRedirectPath(
  rawNext: string | null | undefined,
  fallback = "/account"
): string {
  if (!rawNext || typeof rawNext !== "string") {
    return fallback;
  }

  const trimmed = rawNext.trim();
  if (
    !trimmed ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "https://japaika.local");
    if (
      parsed.origin !== "https://japaika.local" ||
      !parsed.pathname.startsWith("/") ||
      parsed.pathname.startsWith("//")
    ) {
      return fallback;
    }

    const strippedPath = stripCountryPrefix(parsed.pathname).toLowerCase();
    if (strippedPath === "/login" || strippedPath.startsWith("/login/")) {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Builds a market-prefixed `/<country>/login` href preserving a safe intended return path.
 */
export function buildLoginHref(
  currentPath?: string | null,
  country: MarketCountry = DEFAULT_COUNTRY
): string {
  const loginBase = localizePath("/login", country);
  const safePath = resolveSafeRedirectPath(currentPath, "");
  const stripped = safePath ? stripCountryPrefix(safePath.split(/[?#]/)[0] ?? "") : "";

  if (!safePath || stripped === "/") {
    return loginBase;
  }

  return `${loginBase}?next=${encodeURIComponent(safePath)}`;
}

/**
 * Formats seconds into `m:ss` (e.g. `60` -> `"1:00"`, `5` -> `"0:05"`).
 */
export function formatCountdown(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function extractNumericDetail(
  details: ApiErrorDetail[] | undefined,
  key: "retryAfterSeconds" | "remainingAttempts"
): number | null {
  if (!Array.isArray(details)) {
    return null;
  }

  for (const detail of details) {
    const candidate = detail?.[key];
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }
  }
  return null;
}

/**
 * Normalizes backend auth `ApiClientError` codes and validation details
 * into structured field-level vs form-level feedback.
 */
export function parseAuthError(error: unknown): ParsedAuthError {
  if (
    !error ||
    typeof error !== "object" ||
    !("code" in error) ||
    typeof error.code !== "string"
  ) {
    return {
      field: "form",
      message: "Something went wrong. Please try again.",
      retryAfterSeconds: null,
      isSuspended: false,
      shouldResetOtp: false,
    };
  }

  const err = error as {
    status?: number;
    code: string;
    message?: string;
    details?: ApiErrorDetail[];
  };
  const code = err.code;
  const fallbackMessage =
    typeof err.message === "string" && err.message.trim()
      ? err.message.trim()
      : "Unable to complete authentication request.";
  const details = err.details;

  if (code === "VALIDATION_ERROR") {
    const firstDetail = Array.isArray(details) ? details[0] : undefined;
    const rawField = firstDetail?.field;
    const field =
      rawField === "otp" ? "otp" : rawField === "email" ? "email" : "form";
    const detailMessage =
      typeof firstDetail?.message === "string" && firstDetail.message.trim()
        ? firstDetail.message.trim()
        : fallbackMessage;

    return {
      field,
      message: detailMessage,
      retryAfterSeconds: null,
      isSuspended: false,
      shouldResetOtp: false,
    };
  }

  if (code === "INVALID_OTP") {
    const remainingAttempts = extractNumericDetail(details, "remainingAttempts");
    const suffix =
      remainingAttempts !== null
        ? remainingAttempts === 1
          ? " 1 attempt remaining."
          : ` ${remainingAttempts} attempts remaining.`
        : "";

    return {
      field: "otp",
      message: `Invalid verification code.${suffix}`,
      retryAfterSeconds: null,
      isSuspended: false,
      shouldResetOtp: false,
    };
  }

  if (code === "OTP_EXPIRED" || code === "OTP_MAX_ATTEMPTS_EXCEEDED") {
    return {
      field: "otp",
      message: fallbackMessage,
      retryAfterSeconds: null,
      isSuspended: false,
      shouldResetOtp: true,
    };
  }

  if (code === "OTP_COOLDOWN_ACTIVE") {
    const retryAfterSeconds = extractNumericDetail(details, "retryAfterSeconds");
    return {
      field: "form",
      message: fallbackMessage,
      retryAfterSeconds,
      isSuspended: false,
      shouldResetOtp: false,
    };
  }

  if (code === "ACCOUNT_SUSPENDED" || err.status === 403) {
    return {
      field: "form",
      message: fallbackMessage,
      retryAfterSeconds: null,
      isSuspended: true,
      shouldResetOtp: false,
    };
  }

  return {
    field: "form",
    message: fallbackMessage,
    retryAfterSeconds: null,
    isSuspended: false,
    shouldResetOtp: false,
  };
}

export function getCustomerInitials(
  user: Pick<CustomerUser, "fullName" | "email">
): string {
  const trimmedName = user.fullName?.trim();
  if (trimmedName) {
    const parts = trimmedName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
    }
    return trimmedName.slice(0, 2).toUpperCase();
  }

  const localPart = user.email.split("@")[0]?.replace(/[^a-zA-Z0-9]/g, "") ?? "";
  return (localPart.slice(0, 2) || user.email.slice(0, 2) || "J").toUpperCase();
}

export function formatAuthTimestamp(
  iso: string | null | undefined
): string | null {
  if (!iso) {
    return null;
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
