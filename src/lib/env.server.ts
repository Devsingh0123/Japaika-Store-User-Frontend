import "server-only";
import { publicEnv } from "@/lib/env";

function normalizeBaseUrl(url: string | undefined, fallback: string): string {
  const candidate = url?.trim();
  if (!candidate) {
    return fallback;
  }
  return candidate.replace(/\/+$/, "");
}

/**
 * Server-only configuration. Importing this module inside a Client Component
 * triggers a compile-time error via the `server-only` package.
 */
export const serverEnv = {
  apiUrl: normalizeBaseUrl(process.env.API_INTERNAL_URL, publicEnv.apiUrl),
} as const;
