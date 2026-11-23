import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type { ApiSuccessResponse } from "@/types/api";
import type {
  AuthSessionData,
  CustomerUser,
  RequestOtpData,
  RequestOtpPayload,
  VerifyOtpData,
  VerifyOtpPayload,
} from "@/types/auth";

export async function requestOtp(
  payload: RequestOtpPayload
): Promise<RequestOtpData> {
  const response = await apiClient.post<ApiSuccessResponse<RequestOtpData>>(
    API_ENDPOINTS.auth.requestOtp,
    payload
  );
  return response.data.data;
}

export async function verifyOtp(
  payload: VerifyOtpPayload
): Promise<VerifyOtpData> {
  const response = await apiClient.post<ApiSuccessResponse<VerifyOtpData>>(
    API_ENDPOINTS.auth.verifyOtp,
    payload
  );
  return response.data.data;
}

export async function refreshSession(): Promise<CustomerUser> {
  const response = await apiClient.post<ApiSuccessResponse<AuthSessionData>>(
    API_ENDPOINTS.auth.refresh
  );
  return response.data.data.user;
}

export async function logout(): Promise<void> {
  await apiClient.post<ApiSuccessResponse<null>>(API_ENDPOINTS.auth.logout);
}

export async function logoutAll(): Promise<void> {
  await apiClient.post<ApiSuccessResponse<null>>(API_ENDPOINTS.auth.logoutAll);
}

export async function getCurrentCustomer(): Promise<CustomerUser> {
  const response = await apiClient.get<ApiSuccessResponse<AuthSessionData>>(
    API_ENDPOINTS.auth.me
  );
  return response.data.data.user;
}
