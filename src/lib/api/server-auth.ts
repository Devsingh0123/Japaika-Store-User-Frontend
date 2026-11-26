import "server-only";
import { cookies } from "next/headers";
import axios from "axios";
import { createServerAxios } from "@/lib/api/axios";
import { serverEnv } from "@/lib/env.server";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/types/api";
import type { AuthSessionData, CustomerUser } from "@/types/auth";

const ACCESS_COOKIE_NAME = "japaika_user_access";

export interface ServerCustomerResult {
  user: CustomerUser | null;
  isSuspended: boolean;
}

/**
 * Reads the customer access HttpOnly cookie during SSR and validates it via `GET /auth/me`
 * using a stateless server Axios instance so authenticated state never leaks across users.
 */
export async function getServerCurrentCustomer(): Promise<ServerCustomerResult> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;

  if (!accessToken) {
    return { user: null, isSuspended: false };
  }

  const client = createServerAxios({
    baseURL: serverEnv.apiUrl,
    timeoutMs: 2500,
    cookieHeader: `${ACCESS_COOKIE_NAME}=${accessToken}`,
  });

  try {
    const response =
      await client.get<Partial<ApiSuccessResponse<AuthSessionData>>>(
        "/auth/me"
      );
    const payload = response.data;

    if (!payload?.success || !payload.data?.user) {
      return { user: null, isSuspended: false };
    }

    return {
      user: payload.data.user,
      isSuspended: false,
    };
  } catch (error) {
    if (axios.isAxiosError<Partial<ApiErrorResponse>>(error)) {
      if (error.response?.status === 403) {
        return {
          user: null,
          isSuspended: error.response.data?.error?.code === "ACCOUNT_SUSPENDED",
        };
      }
    }
    return { user: null, isSuspended: false };
  }
}
