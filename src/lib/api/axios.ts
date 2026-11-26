import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { publicEnv } from "@/lib/env";
import type {
  ApiErrorDetail,
  ApiErrorResponse,
  ApiSuccessResponse,
} from "@/types/api";
import type { AuthSessionData, CustomerUser } from "@/types/auth";

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuthRefresh?: boolean;
    _retry?: boolean;
  }
  export interface InternalAxiosRequestConfig {
    skipAuthRefresh?: boolean;
    _retry?: boolean;
  }
}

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

const DEFAULT_TIMEOUT_MS = 15_000;
const AUTH_NO_REFRESH_PATHS = new Set([
  "/auth/request-otp",
  "/auth/verify-otp",
  "/auth/refresh",
  "/auth/logout",
]);

let activeRefreshPromise: Promise<CustomerUser> | null = null;

function extractPathname(url: string | undefined): string {
  if (!url) {
    return "";
  }
  const withoutOrigin = url.replace(/^https?:\/\/[^/]+/i, "");
  const withoutApiPrefix = withoutOrigin.replace(/^\/api\/v1(?=\/|$)/i, "");
  return withoutApiPrefix.split("?")[0] || "";
}

function shouldSkipRefresh(config?: InternalAxiosRequestConfig): boolean {
  if (!config || config._retry || config.skipAuthRefresh) {
    return true;
  }
  return AUTH_NO_REFRESH_PATHS.has(extractPathname(config.url));
}

export function normalizeAxiosError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const axiosErr = error as AxiosError<Partial<ApiErrorResponse>>;

    if (axiosErr.response) {
      const { status, data } = axiosErr.response;
      if (data?.error?.code || data?.error?.message) {
        return new ApiClientError({
          status,
          code: data.error.code ?? "API_ERROR",
          message:
            data.error.message ??
            "Something went wrong while communicating with the server.",
          details: Array.isArray(data.error.details) ? data.error.details : [],
        });
      }

      return new ApiClientError({
        status,
        code: `HTTP_${status}`,
        message: "An unexpected error occurred. Please try again.",
      });
    }

    if (axiosErr.code === "ECONNABORTED" || axiosErr.code === "ETIMEDOUT") {
      return new ApiClientError({
        status: 0,
        code: "REQUEST_TIMEOUT",
        message: "The request timed out. Please try again.",
        isNetworkError: true,
      });
    }

    if (axiosErr.code === "ERR_CANCELED") {
      return new ApiClientError({
        status: 0,
        code: "REQUEST_CANCELED",
        message: "The request was canceled.",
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

  return new ApiClientError({
    status: 0,
    code: "UNKNOWN_ERROR",
    message: "An unexpected error occurred. Please try again.",
    isNetworkError: true,
  });
}

export function unwrapApiData<T>(
  response: AxiosResponse<ApiSuccessResponse<T>>
): T {
  return response.data.data;
}

/**
 * Centralized browser Axios client for `user-backend` REST APIs.
 * - Sends HttpOnly cookies (`withCredentials: true`)
 * - Funnels concurrent `401` responses into a single-flight `POST /auth/refresh`
 * - Never triggers refresh on `403` (e.g. `ACCOUNT_SUSPENDED`) or auth-entry paths
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: publicEnv.apiUrl,
  withCredentials: true,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    Accept: "application/json",
  },
});

async function runSingleFlightRefresh(): Promise<CustomerUser> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = apiClient
      .post<ApiSuccessResponse<AuthSessionData>>("/auth/refresh", undefined, {
        skipAuthRefresh: true,
      })
      .then((response) => unwrapApiData(response).user)
      .catch((error) => {
        throw normalizeAxiosError(error);
      })
      .finally(() => {
        activeRefreshPromise = null;
      });
  }

  return activeRefreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const originalConfig = error.config as
        | InternalAxiosRequestConfig
        | undefined;

      if (
        error.response?.status === 401 &&
        originalConfig &&
        !shouldSkipRefresh(originalConfig)
      ) {
        await runSingleFlightRefresh();
        originalConfig._retry = true;
        return apiClient.request(originalConfig);
      }
    }

    return Promise.reject(normalizeAxiosError(error));
  }
);

export interface ServerAxiosOptions {
  baseURL: string;
  timeoutMs?: number;
  cookieHeader?: string;
}

/**
 * Factory for server-side Axios requests (RSC loaders and SSR auth checks).
 * Explicitly stateless—never shares cookies across requests.
 */
export function createServerAxios(options: ServerAxiosOptions): AxiosInstance {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (options.cookieHeader) {
    headers.Cookie = options.cookieHeader;
  }

  return axios.create({
    baseURL: options.baseURL,
    timeout: options.timeoutMs ?? 3000,
    headers,
  });
}

export async function apiGet<T>(
  url: string,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await apiClient.get<ApiSuccessResponse<T>>(url, config);
  return unwrapApiData(response);
}

export async function apiPost<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await apiClient.post<ApiSuccessResponse<T>>(
    url,
    body,
    config
  );
  return unwrapApiData(response);
}

export async function apiPatch<T, B = unknown>(
  url: string,
  body?: B,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await apiClient.patch<ApiSuccessResponse<T>>(
    url,
    body,
    config
  );
  return unwrapApiData(response);
}

export async function apiDelete<T>(
  url: string,
  config?: AxiosRequestConfig
): Promise<T> {
  const response = await apiClient.delete<ApiSuccessResponse<T>>(url, config);
  return unwrapApiData(response);
}
