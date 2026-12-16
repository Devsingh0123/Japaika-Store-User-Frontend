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

export function decodeHtmlEntities(value: string): string {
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

/**
 * Defense-in-depth strict HTML allowlist sanitizer aligned with Japaika's
 * rich-text CMS schema (Legal Pages and FAQs). Strips active tags, event handlers,
 * inline styles, comments, and unsafe URI schemes before rendering.
 */
export function sanitizeRichTextHtml(rawHtml: string | null | undefined): string {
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

const BLOCK_SEPARATOR_TAG_REGEX =
  /<\/?(?:p|div|li|ul|ol|h[1-6]|blockquote|pre|table|thead|tbody|tr|th|td|br|hr)\b[^>]*>/gi;

export function stripHtmlToPlainText(htmlFragment: string | null | undefined): string {
  if (!htmlFragment) {
    return "";
  }
  return decodeHtmlEntities(
    String(htmlFragment)
      .replace(BLOCK_SEPARATOR_TAG_REGEX, " ")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/\s+/g, " ")
    .trim();
}

export interface EmbeddedRichTextOptions {
  /** Lowest heading level allowed inside embedded sections (3 -> h3+, 4 -> h4+). */
  minHeadingLevel?: 3 | 4;
  /** Wrap <table> elements in a horizontal scroll container for narrow viewports. */
  wrapTables?: boolean;
}

/**
 * Sanitizes embedded rich-text HTML, demotes high-level headings so the host page
 * heading hierarchy stays intact, and optionally wraps tables for responsive scrolling.
 */
export function prepareEmbeddedRichTextHtml(
  rawHtml: string | null | undefined,
  options: EmbeddedRichTextOptions = {}
): string {
  const { minHeadingLevel = 3, wrapTables = false } = options;
  let clean = sanitizeRichTextHtml(rawHtml);
  if (!clean) {
    return "";
  }

  if (minHeadingLevel === 4) {
    clean = clean
      .replace(/<(\/?)h3>/gi, "<$1h4>")
      .replace(/<(\/?)h2>/gi, "<$1h4>")
      .replace(/<(\/?)h1>/gi, "<$1h4>");
  } else {
    clean = clean
      .replace(/<(\/?)h2>/gi, "<$1h4>")
      .replace(/<(\/?)h1>/gi, "<$1h3>");
  }

  if (wrapTables) {
    clean = clean
      .replace(/<table>/gi, '<div class="rich-text-table-wrap"><table>')
      .replace(/<\/table>/gi, "</table></div>");
  }

  return clean;
}

/**
 * Extracts a clean, word-boundary-truncated plain-text excerpt from rich-text HTML
 * for SEO meta descriptions and Schema.org JSON-LD.
 */
export function extractPlainTextExcerpt(
  rawHtml: string | null | undefined,
  maxLength = 160
): string {
  const plain = stripHtmlToPlainText(rawHtml);
  if (!plain) {
    return "";
  }

  if (plain.length <= maxLength) {
    return plain;
  }

  const truncated = plain.slice(0, maxLength - 1);
  const lastSpace = truncated.lastIndexOf(" ");
  return `${(lastSpace > 40 ? truncated.slice(0, lastSpace) : truncated).trim()}…`;
}
