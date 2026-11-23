import { QueryClient } from "@tanstack/react-query";
import { isApiClientError } from "@/lib/api/errors";

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) {
    return false;
  }

  // Never retry client errors (400, 401, 403, 404, 429) — only retry transient 5xx/network failures.
  if (isApiClientError(error) && error.status >= 400 && error.status < 500) {
    return false;
  }

  return true;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: shouldRetryQuery,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
