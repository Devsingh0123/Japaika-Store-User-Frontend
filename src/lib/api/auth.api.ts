import { apiGet, apiPost } from "@/lib/api/axios";
import type {
  AuthSessionData,
  CustomerUser,
  RequestOtpData,
  RequestOtpPayload,
  VerifyOtpData,
  VerifyOtpPayload,
} from "@/types/auth";

export const authApi = {
  requestOtp(payload: RequestOtpPayload): Promise<RequestOtpData> {
    return apiPost<RequestOtpData, RequestOtpPayload>(
      "/auth/request-otp",
      payload,
      { skipAuthRefresh: true }
    );
  },

  verifyOtp(payload: VerifyOtpPayload): Promise<VerifyOtpData> {
    return apiPost<VerifyOtpData, VerifyOtpPayload>(
      "/auth/verify-otp",
      payload,
      { skipAuthRefresh: true }
    );
  },

  async refreshSession(): Promise<CustomerUser> {
    const data = await apiPost<AuthSessionData>("/auth/refresh", undefined, {
      skipAuthRefresh: true,
    });
    return data.user;
  },

  async logout(): Promise<void> {
    await apiPost<null>("/auth/logout", undefined, {
      skipAuthRefresh: true,
    });
  },

  async logoutAll(): Promise<void> {
    await apiPost<null>("/auth/logout-all");
  },

  async getCurrentCustomer(signal?: AbortSignal): Promise<CustomerUser> {
    const data = await apiGet<AuthSessionData>("/auth/me", { signal });
    return data.user;
  },
};
