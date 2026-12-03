export function normalizeBaseUrl(
  url: string | undefined,
  fallback = ""
): string {
  const candidate = url?.trim();
  if (!candidate) {
    return fallback.trim().replace(/\/+$/, "");
  }
  return candidate.replace(/\/+$/, "");
}

/**
 * Browser-safe public configuration derived strictly from NEXT_PUBLIC_* variables.
 * Never store secrets or server-only credentials here.
 */
export const publicEnv = {
  apiUrl: normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL),
  siteUrl: normalizeBaseUrl(process.env.NEXT_PUBLIC_SITE_URL),
} as const;
