import type { MarketCountry } from "./market";
import {
  sanitizeRichTextHtml,
  sanitizeSafeHref,
  stripHtmlToPlainText,
} from "./rich-text";

export const LEGAL_SLUG_MAX_LENGTH = 150;
export const LEGAL_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

export { sanitizeSafeHref };
export const sanitizeLegalHtml = sanitizeRichTextHtml;

export function normalizeLegalSlug(rawSlug: string): string | null {
  const trimmed = rawSlug.trim().toLowerCase();
  if (
    !trimmed ||
    trimmed.length > LEGAL_SLUG_MAX_LENGTH ||
    !LEGAL_SLUG_REGEX.test(trimmed)
  ) {
    return null;
  }
  return trimmed;
}

/**
 * Sanitizes legal HTML, strips a redundant leading title heading if repeated
 * inside body markup, and demotes inner H1 elements to H2 so each policy page
 * preserves a single semantic <h1> hero heading.
 */
export function prepareLegalHtml(
  rawHtml: string | null | undefined,
  pageTitle: string
): string {
  let html = sanitizeRichTextHtml(rawHtml);
  if (!html) {
    return "";
  }

  html = html.replace(/<(\/?)h1>/gi, "<$1h2>");

  const normalizedTitle = pageTitle.trim().toLowerCase();
  const leadingHeadingMatch = /^\s*<h2>([\s\S]*?)<\/h2>/i.exec(html);
  if (leadingHeadingMatch) {
    const innerText = stripHtmlToPlainText(leadingHeadingMatch[1]).toLowerCase();
    if (innerText === normalizedTitle) {
      html = html.slice(leadingHeadingMatch[0].length).trim();
    }
  }

  return html;
}

export function formatLegalDate(
  isoDate: string | null | undefined,
  country: MarketCountry = "IN"
): string | null {
  if (!isoDate) {
    return null;
  }

  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  const locale = country === "IN" ? "en-IN" : "en-US";
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}
