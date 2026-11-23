import axios, { type InternalAxiosRequestConfig } from "axios";
import { publicEnv } from "@/lib/env";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { ApiClientError, normalizeApiError } from "@/lib/api/errors";
import type { ApiSuccessResponse } from "@/types/api";
import type { AuthSessionData, CustomerUser } from "@/types/auth";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _skipAuthRefresh?: boolean;
}

type SessionExpiredHandler = (error: ApiClientError) => void;
type SessionRefreshedHandler = (user: CustomerUser) => void;

const AUTH_NO_REFRESH_PATHS: readonly string[] = [
  API_ENDPOINTS.auth.requestOtp,
  API_ENDPOINTS.auth.verifyOtp,
  API_ENDPOINTS.auth.refresh,
  API_ENDPOINTS.auth.logout,
];

let onSessionExpired: SessionExpiredHandler | null = null;
let onSessionRefreshed: SessionRefreshedHandler | null = null;
let activeRefreshPromise: Promise<CustomerUser> | null = null;

export function registerAuthCallbacks(callbacks: {
  onSessionExpired?: SessionExpiredHandler;
  onSessionRefreshed?: SessionRefreshedHandler;
}): () => void {
  onSessionExpired = callbacks.onSessionExpired ?? null;
  onSessionRefreshed = callbacks.onSessionRefreshed ?? null;

  return () => {
    onSessionExpired = null;
    onSessionRefreshed = null;
  };
}

function shouldSkipRefresh(config: RetryableRequestConfig): boolean {
  if (config._retry || config._skipAuthRefresh) {
    return true;
  }

  const requestUrl = config.url ?? "";
  return AUTH_NO_REFRESH_PATHS.some((path) => requestUrl.includes(path));
}

/**
 * Shared Axios instance configured for user-backend HttpOnly cookie auth.
 * - `withCredentials: true` ensures `japaika_user_access` and `japaika_user_refresh` cookies are sent.
 * - Single-flight refresh queue ensures concurrent 401s invoke POST /api/v1/auth/refresh only once,
 *   preventing refresh-token family revocation (`401 REFRESH_TOKEN_REUSE_DETECTED`).
 * - HTTP 403 responses are never retried via refresh and never auto-logout users globally.
 */
export const apiClient = axios.create({
  baseURL: publicEnv.apiUrl,
  withCredentials: true,
  timeout: 15_000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

async function runSingleFlightRefresh(): Promise<CustomerUser> {
  if (!activeRefreshPromise) {
    activeRefreshPromise = axios
      .post<ApiSuccessResponse<AuthSessionData>>(
        `${publicEnv.apiUrl}${API_ENDPOINTS.auth.refresh}`,
        undefined,
        {
          withCredentials: true,
          timeout: 15_000,
          headers: {
            Accept: "application/json",
          },
        }
      )
      .then((response) => {
        const user = response.data.data.user;
        onSessionRefreshed?.(user);
        return user;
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
    if (!axios.isAxiosError(error) || !error.config) {
      return Promise.reject(normalizeApiError(error));
    }

    const originalRequest = error.config as RetryableRequestConfig;
    const status = error.response?.status;

    // Only attempt session recovery on HTTP 401 authentication failures.
    // HTTP 403 (authorization / ACCOUNT_SUSPENDED) passes through without refresh loops.
    if (status === 401 && !shouldSkipRefresh(originalRequest)) {
      originalRequest._retry = true;

      try {
        await runSingleFlightRefresh();
        return apiClient.request(originalRequest);
      } catch (refreshError) {
        const normalizedRefreshError = normalizeApiError(refreshError);
        onSessionExpired?.(normalizedRefreshError);
        return Promise.reject(normalizedRefreshError);
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);
