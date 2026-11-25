const DEFAULT_PUBLIC_API_URL = "http://localhost:5000/api/v1";
const DEFAULT_SITE_URL = "http://localhost:3000";

export function normalizeBaseUrl(
  url: string | undefined,
  fallback: string
): string {
  const candidate = url?.trim();
  if (!candidate) {
    return fallback;
  }
  return candidate.replace(/\/+$/, "");
}

/**
 * Browser-safe public configuration derived strictly from NEXT_PUBLIC_* variables.
 * Never store secrets or server-only credentials here.
 */
export const publicEnv = {
  apiUrl: normalizeBaseUrl(
    process.env.NEXT_PUBLIC_API_URL,
    DEFAULT_PUBLIC_API_URL
  ),
  siteUrl: normalizeBaseUrl(
    process.env.NEXT_PUBLIC_SITE_URL,
    DEFAULT_SITE_URL
  ),
} as const;
