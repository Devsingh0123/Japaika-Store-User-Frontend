import "server-only";
import { normalizeBaseUrl, publicEnv } from "@/lib/env";

/**
 * Server-only configuration. Importing this module inside a Client Component
 * triggers a compile-time error via the `server-only` package.
 */
export const serverEnv = {
  apiUrl: normalizeBaseUrl(process.env.API_INTERNAL_URL, publicEnv.apiUrl),
} as const;
