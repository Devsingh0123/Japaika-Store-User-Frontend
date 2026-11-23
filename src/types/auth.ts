export type CustomerStatus = "active" | "suspended";

export interface CustomerUser {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  isEmailVerified: boolean;
  status: CustomerStatus;
  lastLoginAt: string | null;
  createdAt: string | null;
}

export interface RequestOtpPayload {
  email: string;
}

export interface RequestOtpData {
  email: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
}

export interface VerifyOtpPayload {
  email: string;
  otp: string;
}

export interface VerifyOtpData {
  isNewUser: boolean;
  user: CustomerUser;
}

export interface AuthSessionData {
  user: CustomerUser;
}
