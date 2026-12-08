import type { PaginationMeta } from "./catalog";

export type ReviewStatus = "pending" | "approved" | "rejected";
export type ReviewSource = "customer" | "admin";
export type ReviewSortOption = "newest" | "highest" | "lowest";

export interface RatingDistribution {
  "5": number;
  "4": number;
  "3": number;
  "2": number;
  "1": number;
}

export interface ProductRatingSummary {
  averageRating: number;
  totalReviews: number;
}

export interface RatingSummary extends ProductRatingSummary {
  distribution: RatingDistribution;
}

export interface ReviewImage {
  url: string;
  altText: string | null;
}

export interface ReviewProductRef {
  id: string;
  name: string;
  slug: string;
}

export interface PublicReviewItem {
  id: string;
  productId: string;
  rating: number;
  title: string | null;
  comment: string;
  images: ReviewImage[];
  reviewerName: string;
  reviewerLocation: string | null;
  isVerifiedPurchase: boolean;
  source: ReviewSource;
  createdAt: string;
  updatedAt: string;
  product?: ReviewProductRef | null;
}

export interface CustomerOwnReview extends PublicReviewItem {
  orderId: string | null;
  status: ReviewStatus;
}

export interface ProductReviewsQueryParams {
  page?: number;
  limit?: number;
  rating?: number;
  verifiedOnly?: boolean;
  withImages?: boolean;
  sort?: ReviewSortOption;
}

export interface GlobalReviewsQueryParams extends ProductReviewsQueryParams {
  excludeProductSlug?: string;
}

export interface MyReviewsQueryParams {
  page?: number;
  limit?: number;
  status?: ReviewStatus;
}

export interface ReviewImageInput {
  url: string;
  altText?: string | null;
}

export interface CreateReviewPayload {
  rating: number;
  title?: string | null;
  comment: string;
}

export interface UpdateReviewPayload {
  rating?: number;
  title?: string | null;
  comment?: string;
  images?: ReviewImageInput[] | null;
}

export interface ReviewFormSubmitValues {
  rating: number;
  title: string | null;
  comment: string;
  retainedImages: ReviewImageInput[];
  files: File[];
}

export interface ProductReviewsResponse {
  product: ReviewProductRef;
  summary: RatingSummary;
  items: PublicReviewItem[];
  pagination: PaginationMeta;
}

export interface GlobalReviewsResponse {
  summary: RatingSummary;
  items: PublicReviewItem[];
  pagination: PaginationMeta;
}

export interface MyProductReviewStatusResponse {
  product: ReviewProductRef;
  hasDeliveredOrder: boolean;
  canSubmitReview: boolean;
  review: CustomerOwnReview | null;
}

export interface MyReviewsResponse {
  items: CustomerOwnReview[];
  pagination: PaginationMeta;
}

export interface ReviewMutationResponse {
  review: CustomerOwnReview;
}

export interface DeleteReviewResponse {
  deletedReviewId: string;
}
