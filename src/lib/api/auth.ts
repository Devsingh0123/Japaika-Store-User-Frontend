import { apiRequest } from "@/lib/api/client";
import type {
  AuthSessionData,
  CustomerUser,
  RequestOtpData,
  RequestOtpPayload,
  VerifyOtpData,
  VerifyOtpPayload,
} from "@/types/auth";

export function requestOtp(
  payload: RequestOtpPayload
): Promise<RequestOtpData> {
  return apiRequest<RequestOtpData>("/auth/request-otp", {
    method: "POST",
    body: payload,
  });
}

export function verifyOtp(payload: VerifyOtpPayload): Promise<VerifyOtpData> {
  return apiRequest<VerifyOtpData>("/auth/verify-otp", {
    method: "POST",
    body: payload,
  });
}

export async function logout(): Promise<void> {
  await apiRequest<null>("/auth/logout", { method: "POST" });
}

export async function logoutAll(): Promise<void> {
  await apiRequest<null>("/auth/logout-all", { method: "POST" });
}

export async function getCurrentCustomer(): Promise<CustomerUser> {
  const data = await apiRequest<AuthSessionData>("/auth/me");
  return data.user;
}
