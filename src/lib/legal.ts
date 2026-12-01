import type { MarketCountry } from "./market";

export const LEGAL_SLUG_MAX_LENGTH = 150;
export const LEGAL_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;

const ALLOWED_HTML_TAGS = new Set([
  "p",
  "br",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "ul",
  "ol",
  "li",
  "blockquote",
  "hr",
  "a",
  "code",
  "pre",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "sub",
  "sup",
]);

const VOID_HTML_TAGS = new Set(["br", "hr"]);

const STRIPPED_BLOCK_TAGS_REGEX =
  /<\s*(script|style|iframe|object|embed|svg|math|form|textarea|select|xml)\b[^>]*>[\s\S]*?<\/\s*\1\s*>/gi;

const HTML_COMMENT_REGEX = /<!--[\s\S]*?-->/g;
const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&#(\d+);?/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    });
}

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function extractRawAttribute(attrsText: string, attrName: string): string | null {
  const quotedDouble = new RegExp(
    `\\b${attrName}\\s*=\\s*"([^"]*)"`,
    "i"
  ).exec(attrsText);
  if (quotedDouble) {
    return quotedDouble[1];
  }

  const quotedSingle = new RegExp(
    `\\b${attrName}\\s*=\\s*'([^']*)'`,
    "i"
  ).exec(attrsText);
  if (quotedSingle) {
    return quotedSingle[1];
  }

  const unquoted = new RegExp(
    `\\b${attrName}\\s*=\\s*([^\\s"'>]+)`,
    "i"
  ).exec(attrsText);
  return unquoted ? unquoted[1] : null;
}

export function sanitizeSafeHref(
  rawHref: string | null
): { href: string; isExternalHttp: boolean } | null {
  if (!rawHref) {
    return null;
  }

  const decoded = decodeHtmlEntities(rawHref)
    .replace(/[\u0000-\u0020\u007F]+/g, "")
    .trim();

  if (!decoded) {
    return null;
  }

  if (
    (decoded.startsWith("/") && !decoded.startsWith("//")) ||
    decoded.startsWith("#")
  ) {
    return { href: decoded, isExternalHttp: false };
  }

  try {
    const parsed = new URL(decoded);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === "http:" || protocol === "https:") {
      return { href: decoded, isExternalHttp: true };
    }
    if (protocol === "mailto:" || protocol === "tel:") {
      return { href: decoded, isExternalHttp: false };
    }
  } catch {
    return null;
  }

  return null;
}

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
 * Defense-in-depth strict HTML allowlist sanitizer aligned with Japaika's
 * rich-text legal editor schema. Strips active tags, event handlers, inline
 * styles, comments, and unsafe URI schemes before rendering.
 */
export function sanitizeLegalHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml) {
    return "";
  }

  let cleaned = String(rawHtml).replace(CONTROL_CHARS_REGEX, "").trim();
  let previous = "";

  // Loop until comments and dangerous container blocks are completely removed.
  while (cleaned !== previous) {
    previous = cleaned;
    cleaned = cleaned
      .replace(HTML_COMMENT_REGEX, "")
      .replace(STRIPPED_BLOCK_TAGS_REGEX, "");
  }

  return cleaned
    .replace(
      /<\s*(\/?)\s*([a-zA-Z0-9:-]+)([^>]*)>/g,
      (_match, slash: string, rawTagName: string, attrsText = "") => {
        const isClosing = slash === "/";
        let tag = rawTagName.toLowerCase();

        if (tag === "div") {
          tag = "p";
        }

        if (!ALLOWED_HTML_TAGS.has(tag)) {
          return "";
        }

        if (VOID_HTML_TAGS.has(tag)) {
          return isClosing ? "" : `<${tag}>`;
        }

        if (isClosing) {
          return `</${tag}>`;
        }

        if (tag === "a") {
          const rawHref = extractRawAttribute(attrsText, "href");
          const safeLink = sanitizeSafeHref(rawHref);
          if (!safeLink) {
            return "<a>";
          }

          const rawTarget = extractRawAttribute(attrsText, "target");
          const openNewTab =
            safeLink.isExternalHttp || rawTarget?.toLowerCase() === "_blank";
          const targetAttrs = openNewTab
            ? ' target="_blank" rel="noopener noreferrer"'
            : "";

          return `<a href="${escapeHtmlAttribute(safeLink.href)}"${targetAttrs}>`;
        }

        if (tag === "th" || tag === "td") {
          const spanAttrs: string[] = [];
          for (const attr of ["colspan", "rowspan"]) {
            const val = extractRawAttribute(attrsText, attr);
            if (val && /^\d+$/.test(val)) {
              const num = Number(val);
              if (num >= 1 && num <= 20) {
                spanAttrs.push(`${attr}="${num}"`);
              }
            }
          }
          return spanAttrs.length > 0
            ? `<${tag} ${spanAttrs.join(" ")}>`
            : `<${tag}>`;
        }

        return `<${tag}>`;
      }
    )
    .trim();
}

function stripTagsToPlainText(htmlFragment: string): string {
  return decodeHtmlEntities(htmlFragment.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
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
  let html = sanitizeLegalHtml(rawHtml);
  if (!html) {
    return "";
  }

  html = html.replace(/<(\/?)h1>/gi, "<$1h2>");

  const normalizedTitle = pageTitle.trim().toLowerCase();
  const leadingHeadingMatch = /^\s*<h2>([\s\S]*?)<\/h2>/i.exec(html);
  if (leadingHeadingMatch) {
    const innerText = stripTagsToPlainText(leadingHeadingMatch[1]).toLowerCase();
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
