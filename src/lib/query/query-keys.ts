import type { MarketCountry } from "@/lib/market";
import type { ProductsQueryParams } from "@/types/catalog";
import type { FaqsQueryParams } from "@/types/faq";
import type {
  GlobalReviewsQueryParams,
  MyReviewsQueryParams,
  ProductReviewsQueryParams,
} from "@/types/review";

export const queryKeys = {
  auth: {
    all: ["auth"] as const,
    me: () => [...queryKeys.auth.all, "me"] as const,
  },
  profile: {
    all: ["profile"] as const,
    detail: () => [...queryKeys.profile.all, "detail"] as const,
  },
  addresses: {
    all: ["addresses"] as const,
    list: (country?: MarketCountry) =>
      [...queryKeys.addresses.all, "list", country ?? "ALL"] as const,
    detail: (id: string) => [...queryKeys.addresses.all, "detail", id] as const,
    lookup: (country: MarketCountry, postalCode: string) =>
      [...queryKeys.addresses.all, "lookup", country, postalCode] as const,
  },
  catalog: {
    all: ["catalog"] as const,
    categories: (country: MarketCountry) =>
      [...queryKeys.catalog.all, "categories", country] as const,
    categoryBySlug: (country: MarketCountry, slug: string) =>
      [...queryKeys.catalog.all, "category", country, slug] as const,
    products: (params: ProductsQueryParams) =>
      [...queryKeys.catalog.all, "products", params] as const,
    productBySlug: (country: MarketCountry, slug: string) =>
      [...queryKeys.catalog.all, "product", country, slug] as const,
  },
  coupons: {
    all: ["coupons"] as const,
    publicList: (country: MarketCountry) =>
      [...queryKeys.coupons.all, "public", country] as const,
    validate: (
      country: MarketCountry,
      couponCode: string,
      itemsSignature: string
    ) =>
      [
        ...queryKeys.coupons.all,
        "validate",
        country,
        couponCode,
        itemsSignature,
      ] as const,
  },
  checkout: {
    all: ["checkout"] as const,
    shipping: (country: MarketCountry) =>
      [...queryKeys.checkout.all, "shipping", country] as const,
  },
  orders: {
    all: ["orders"] as const,
    list: (params: { page?: number; limit?: number; status?: string }) =>
      [...queryKeys.orders.all, "list", params] as const,
    detail: (orderNumber: string) =>
      [...queryKeys.orders.all, "detail", orderNumber.trim().toUpperCase()] as const,
    invoice: (orderNumber: string) =>
      [...queryKeys.orders.all, "invoice", orderNumber.trim().toUpperCase()] as const,
  },
  faqs: {
    all: ["faqs"] as const,
    list: (params: FaqsQueryParams = {}) =>
      [...queryKeys.faqs.all, "list", params] as const,
    detail: (id: string) =>
      [...queryKeys.faqs.all, "detail", id.trim()] as const,
  },
  reviews: {
    all: ["reviews"] as const,
    productList: (slug: string, params: ProductReviewsQueryParams = {}) =>
      [
        ...queryKeys.reviews.all,
        "product",
        slug.trim().toLowerCase(),
        params,
      ] as const,
    globalList: (params: GlobalReviewsQueryParams = {}) =>
      [...queryKeys.reviews.all, "global", params] as const,
    myProductStatus: (slug: string) =>
      [
        ...queryKeys.reviews.all,
        "my-product",
        slug.trim().toLowerCase(),
      ] as const,
    myList: (params: MyReviewsQueryParams = {}) =>
      [...queryKeys.reviews.all, "my-list", params] as const,
  },
} as const;
