import type { FaqItem, FaqsQueryParams } from "@/types/faq";
import { sanitizeRichTextHtml, stripHtmlToPlainText } from "./rich-text";

export const MAX_FAQ_CATEGORY_LENGTH = 100;
export const MAX_FAQ_SEARCH_LENGTH = 120;
export const DEFAULT_FAQ_LIMIT = 50;
export const MAX_FAQ_LIMIT = 100;
export const FAQ_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidFaqId(rawId: string | null | undefined): boolean {
  if (typeof rawId !== "string") {
    return false;
  }
  return FAQ_UUID_REGEX.test(rawId.trim());
}

/**
 * Normalizes query parameters for GET /api/v1/faqs matching backend Zod validation:
 * clamps limit (1..100), trims category/search lengths, and prevents combining
 * category with uncategorized=true (rejected with 400 VALIDATION_ERROR).
 */
export function normalizeFaqsQueryParams(
  params: FaqsQueryParams = {}
): FaqsQueryParams {
  const normalized: FaqsQueryParams = {};

  const trimmedCategory =
    typeof params.category === "string"
      ? params.category.trim().slice(0, MAX_FAQ_CATEGORY_LENGTH)
      : "";

  if (trimmedCategory) {
    normalized.category = trimmedCategory;
  } else if (typeof params.uncategorized === "boolean") {
    normalized.uncategorized = params.uncategorized;
  }

  const trimmedSearch =
    typeof params.search === "string"
      ? params.search.trim().slice(0, MAX_FAQ_SEARCH_LENGTH)
      : "";
  if (trimmedSearch) {
    normalized.search = trimmedSearch;
  }

  if (typeof params.limit === "number" && Number.isFinite(params.limit)) {
    const integerLimit = Math.trunc(params.limit);
    normalized.limit = Math.min(Math.max(integerLimit, 1), MAX_FAQ_LIMIT);
  } else {
    normalized.limit = DEFAULT_FAQ_LIMIT;
  }

  return normalized;
}

/**
 * Sanitizes FAQ HTML answers and demotes <h1>/<h2> elements down to <h3>/<h4>
 * so embedded FAQs never disturb the host page heading hierarchy.
 */
export function prepareFaqAnswerHtml(rawAnswer: string | null | undefined): string {
  const clean = sanitizeRichTextHtml(rawAnswer);
  if (!clean) {
    return "";
  }

  return clean
    .replace(/<(\/?)h2>/gi, "<$1h4>")
    .replace(/<(\/?)h1>/gi, "<$1h3>");
}

export function buildFaqPageJsonLd(items: readonly FaqItem[]) {
  const mainEntity = items
    .map((item) => {
      const name = item.question.trim();
      const text = stripHtmlToPlainText(item.answer);
      if (!name || !text) {
        return null;
      }
      return {
        "@type": "Question",
        name,
        acceptedAnswer: {
          "@type": "Answer",
          text,
        },
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  if (mainEntity.length === 0) {
    return null;
  }

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity,
  };
}
