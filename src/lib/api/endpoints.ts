/**
 * Centralized user-backend REST API endpoint paths relative to NEXT_PUBLIC_API_URL (/api/v1).
 * Strictly aligned with ../docs/USER_API_CONTRACTS.md.
 */
export const API_ENDPOINTS = {
  health: "/health",
  auth: {
    requestOtp: "/auth/request-otp",
    verifyOtp: "/auth/verify-otp",
    refresh: "/auth/refresh",
    logout: "/auth/logout",
    logoutAll: "/auth/logout-all",
    me: "/auth/me",
  },
  catalog: {
    categories: "/categories",
    categoryBySlug: (slug: string) =>
      `/categories/${encodeURIComponent(slug)}`,
    products: "/products",
    productBySlug: (slug: string) => `/products/${encodeURIComponent(slug)}`,
  },
  banners: "/banners",
} as const;
