import { publicEnv } from "@/lib/env";
import type { ApiErrorDetail, ApiErrorResponse, ApiSuccessResponse } from "@/types/api";
import type { AuthSessionData, CustomerUser } from "@/types/auth";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];
  readonly isNetworkError: boolean;

  constructor(params: {
    status: number;
    code: string;
    message: string;
    details?: ApiErrorDetail[];
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = "ApiClientError";
    this.status = params.status;
    this.code = params.code;
    this.details = params.details ?? [];
    this.isNetworkError = Boolean(params.isNetworkError);
  }
}

export function isApiClientError(error: unknown): error is ApiClientError {
  return error instanceof ApiClientError;
}

export function buildQueryString(params: object): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }
    searchParams.set(
      key,
      typeof value === "boolean" ? (value ? "true" : "false") : String(value)
    );
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  params?: object;
  headers?: HeadersInit;
  signal?: AbortSignal;
  timeoutMs?: number;
  skipAuthRefresh?: boolean;
}

const DEFAULT_TIMEOUT_MS = 15_000;
const AUTH_NO_REFRESH_PATHS = new Set([
  "/auth/request-otp",
  "/auth/verify-otp",
  "/auth/refresh",
  "/auth/logout",
]);

let activeRefreshPromise: Promise<CustomerUser> | null = null;

function shouldSkipRefresh(
  path: string,
  hasRetried: boolean,
  skipAuthRefresh?: boolean
): boolean {
  if (hasRetried || skipAuthRefresh) {
    return true;
  }

  const normalizedPath = path.split("?")[0];
  return AUTH_NO_REFRESH_PATHS.has(normalizedPath);
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  try {
    const payload = (await response.json()) as
      | Partial<ApiErrorResponse>
      | undefined;

    if (payload?.error?.code || payload?.error?.message) {
      return new ApiClientError({
        status: response.status,
        code: payload.error.code ?? "API_ERROR",
        message:
          payload.error.message ??
          "Something went wrong while communicating with the server.",
        details: Array.isArray(payload.error.details)
          ? payload.error.details
          : [],
      });
    }
  } catch {
    // Non-JSON error response falls through to generic HTTP error.
  }

  return new ApiClientError({
    status: response.status,
    code: `HTTP_${response.status}`,
    message: "An unexpected error occurred. Please try again.",
  });
}

function normalizeFetchException(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (
    error instanceof Error &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  ) {
    return new ApiClientError({
      status: 0,
      code: "REQUEST_TIMEOUT",
      message: "The request timed out. Please try again.",
      isNetworkError: true,
    });
  }

  return new ApiClientError({
    status: 0,
    code: "NETWORK_ERROR",
    message: "Unable to reach the store service. Please check your connection.",
    isNetworkError: true,
  });
}

async function executeJsonFetch(
  url: string,
  options: ApiRequestOptions
): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  let serializedBody: string | undefined;
  if (options.body !== undefined) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    serializedBody = JSON.stringify(options.body);
  }

  return fetch(url, {
    method: options.method ?? "GET",
    credentials: "include",
    headers,
    body: serializedBody,
    signal:
      options.signal ??
      AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
  });
}

async function runSingleFlightRefresh(): Promise<CustomerUser> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = executeJsonFetch(`${publicEnv.apiUrl}/auth/refresh`, {
      method: "POST",
    })
      .then(async (response) => {
        if (!response.ok) {
          throw await parseErrorResponse(response);
        }
        const payload =
          (await response.json()) as ApiSuccessResponse<AuthSessionData>;
        return payload.data.user;
      })
      .catch((error) => {
        throw normalizeFetchException(error);
      })
      .finally(() => {
        activeRefreshPromise = null;
      });
  }

  return activeRefreshPromise;
}

/**
 * Centralized user-backend fetch wrapper with HttpOnly cookies and single-flight 401 refresh.
 * HTTP 403 responses (e.g. ACCOUNT_SUSPENDED) pass straight through without triggering refresh.
 */
export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
  hasRetried = false
): Promise<T> {
  const query = options.params ? buildQueryString(options.params) : "";
  const url = `${publicEnv.apiUrl}${path}${query}`;

  let response: Response;
  try {
    response = await executeJsonFetch(url, options);
  } catch (error) {
    throw normalizeFetchException(error);
  }

  if (
    response.status === 401 &&
    !shouldSkipRefresh(path, hasRetried, options.skipAuthRefresh)
  ) {
    await runSingleFlightRefresh();
    return apiRequest<T>(path, options, true);
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const payload = (await response.json()) as ApiSuccessResponse<T>;
  return payload.data;
}
