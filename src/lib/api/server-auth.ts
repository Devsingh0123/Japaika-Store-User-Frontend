import "server-only";
import { cookies } from "next/headers";
import { serverEnv } from "@/lib/env.server";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/types/api";
import type { AuthSessionData, CustomerUser } from "@/types/auth";

const ACCESS_COOKIE_NAME = "japaika_user_access";

export interface ServerCustomerResult {
  user: CustomerUser | null;
  isSuspended: boolean;
}

/**
 * Reads the customer access HttpOnly cookie during SSR and validates it via `GET /auth/me`.
 * Strictly uncached (`cache: "no-store"`) so authenticated state never leaks across users.
 */
export async function getServerCurrentCustomer(): Promise<ServerCustomerResult> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;

  if (!accessToken) {
    return { user: null, isSuspended: false };
  }

  try {
    const response = await fetch(`${serverEnv.apiUrl}/auth/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Cookie: `${ACCESS_COOKIE_NAME}=${accessToken}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });

    if (response.status === 403) {
      const errorPayload = (await response
        .json()
        .catch(() => null)) as Partial<ApiErrorResponse> | null;
      return {
        user: null,
        isSuspended: errorPayload?.error?.code === "ACCOUNT_SUSPENDED",
      };
    }

    if (!response.ok) {
      return { user: null, isSuspended: false };
    }

    const payload = (await response.json()) as Partial<
      ApiSuccessResponse<AuthSessionData>
    >;

    if (!payload?.success || !payload.data?.user) {
      return { user: null, isSuspended: false };
    }

    return {
      user: payload.data.user,
      isSuspended: false,
    };
  } catch {
    return { user: null, isSuspended: false };
  }
}
