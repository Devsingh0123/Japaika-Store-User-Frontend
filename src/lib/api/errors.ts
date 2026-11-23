import axios from "axios";
import type { ApiErrorDetail, ApiErrorResponse } from "@/types/api";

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

export function normalizeApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const payload = error.response?.data as
      | Partial<ApiErrorResponse>
      | undefined;

    if (payload?.error?.code || payload?.error?.message) {
      return new ApiClientError({
        status,
        code: payload.error.code ?? "API_ERROR",
        message:
          payload.error.message ??
          "Something went wrong while communicating with the server.",
        details: Array.isArray(payload.error.details)
          ? payload.error.details
          : [],
        isNetworkError: status === 0,
      });
    }

    if (!error.response) {
      return new ApiClientError({
        status: 0,
        code: error.code === "ECONNABORTED" ? "REQUEST_TIMEOUT" : "NETWORK_ERROR",
        message:
          error.code === "ECONNABORTED"
            ? "The request timed out. Please try again."
            : "Unable to reach the store service. Please check your connection.",
        isNetworkError: true,
      });
    }

    return new ApiClientError({
      status,
      code: `HTTP_${status}`,
      message: "An unexpected error occurred. Please try again.",
    });
  }

  return new ApiClientError({
    status: 0,
    code: "UNKNOWN_ERROR",
    message:
      error instanceof Error
        ? error.message
        : "An unexpected error occurred. Please try again.",
  });
}
