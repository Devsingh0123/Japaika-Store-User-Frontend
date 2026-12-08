import {
  apiDelete,
  apiGet,
  apiPatch,
  apiPost,
  buildQueryString,
  isApiClientError,
} from "./axios";
import type { SemanticBadgeVariant } from "../checkout-helpers";
import type {
  CreateReviewPayload,
  DeleteReviewResponse,
  GlobalReviewsQueryParams,
  GlobalReviewsResponse,
  MyProductReviewStatusResponse,
  MyReviewsQueryParams,
  MyReviewsResponse,
  ProductReviewsQueryParams,
  ProductReviewsResponse,
  ReviewImageInput,
  ReviewMutationResponse,
  ReviewStatus,
  UpdateReviewPayload,
} from "../../types/review";

export const MAX_REVIEW_IMAGES = 5;
export const MAX_REVIEW_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_REVIEW_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;
export const REVIEW_IMAGE_ACCEPT = ALLOWED_REVIEW_IMAGE_TYPES.join(",");
export const MIN_REVIEW_COMMENT_LENGTH = 10;
export const MAX_REVIEW_COMMENT_LENGTH = 2000;
export const MAX_REVIEW_TITLE_LENGTH = 150;

const ALLOWED_IMAGE_MIME_SET = new Set<string>(ALLOWED_REVIEW_IMAGE_TYPES);
const MULTIPART_UPLOAD_TIMEOUT_MS = 30_000;

export function buildReviewRequestBody<T extends object>(
  payload: T,
  files?: readonly File[]
): T | FormData {
  if (!files || files.length === 0) {
    return payload;
  }

  const formData = new FormData();
  formData.append("payload", JSON.stringify(payload));
  for (const file of files) {
    formData.append("images", file);
  }
  return formData;
}

export const reviewsApi = {
  getProductReviews(
    slug: string,
    params: ProductReviewsQueryParams = {},
    signal?: AbortSignal
  ): Promise<ProductReviewsResponse> {
    const query = buildQueryString(params);
    return apiGet<ProductReviewsResponse>(
      `/products/${encodeURIComponent(slug.trim().toLowerCase())}/reviews${query}`,
      {
        signal,
        skipAuthRefresh: true,
      }
    );
  },

  getGlobalReviews(
    params: GlobalReviewsQueryParams = {},
    signal?: AbortSignal
  ): Promise<GlobalReviewsResponse> {
    const query = buildQueryString(params);
    return apiGet<GlobalReviewsResponse>(`/reviews${query}`, {
      signal,
      skipAuthRefresh: true,
    });
  },

  getMyProductReviewStatus(
    slug: string,
    signal?: AbortSignal
  ): Promise<MyProductReviewStatusResponse> {
    return apiGet<MyProductReviewStatusResponse>(
      `/products/${encodeURIComponent(slug.trim().toLowerCase())}/reviews/me`,
      { signal }
    );
  },

  getMyReviews(
    params: MyReviewsQueryParams = {},
    signal?: AbortSignal
  ): Promise<MyReviewsResponse> {
    const query = buildQueryString(params);
    return apiGet<MyReviewsResponse>(`/reviews/me${query}`, { signal });
  },

  createProductReview(
    slug: string,
    payload: CreateReviewPayload,
    files: readonly File[] = []
  ): Promise<ReviewMutationResponse> {
    const body = buildReviewRequestBody(payload, files);
    return apiPost<ReviewMutationResponse, CreateReviewPayload | FormData>(
      `/products/${encodeURIComponent(slug.trim().toLowerCase())}/reviews`,
      body,
      files.length > 0 ? { timeout: MULTIPART_UPLOAD_TIMEOUT_MS } : undefined
    );
  },

  updateReview(
    reviewId: string,
    payload: UpdateReviewPayload,
    files: readonly File[] = []
  ): Promise<ReviewMutationResponse> {
    const body = buildReviewRequestBody(payload, files);
    return apiPatch<ReviewMutationResponse, UpdateReviewPayload | FormData>(
      `/reviews/${encodeURIComponent(reviewId.trim())}`,
      body,
      files.length > 0 ? { timeout: MULTIPART_UPLOAD_TIMEOUT_MS } : undefined
    );
  },

  deleteReview(reviewId: string): Promise<DeleteReviewResponse> {
    return apiDelete<DeleteReviewResponse>(
      `/reviews/${encodeURIComponent(reviewId.trim())}`
    );
  },
};

export function validateReviewImageFiles(
  files: readonly Pick<File, "type" | "size" | "name">[],
  existingCount = 0
): string | null {
  if (existingCount + files.length > MAX_REVIEW_IMAGES) {
    return `You can upload up to ${MAX_REVIEW_IMAGES} photos per review.`;
  }

  for (const file of files) {
    if (!ALLOWED_IMAGE_MIME_SET.has(file.type)) {
      return `"${file.name}" is not a supported image. Please select JPEG, PNG, WebP, or AVIF files.`;
    }
    if (file.size <= 0 || file.size > MAX_REVIEW_IMAGE_SIZE_BYTES) {
      return `"${file.name}" exceeds the 5 MB per-photo size limit.`;
    }
  }

  return null;
}

export interface ReviewFormDraft {
  rating: number;
  title: string;
  comment: string;
  retainedImages?: readonly ReviewImageInput[];
  files?: readonly Pick<File, "type" | "size" | "name">[];
}

export type ReviewFormField = "rating" | "title" | "comment" | "images";

export function validateReviewForm(input: ReviewFormDraft): {
  fieldErrors: Partial<Record<ReviewFormField, string>>;
  payload: CreateReviewPayload | null;
} {
  const fieldErrors: Partial<Record<ReviewFormField, string>> = {};

  if (
    !Number.isInteger(input.rating) ||
    input.rating < 1 ||
    input.rating > 5
  ) {
    fieldErrors.rating = "Please select a rating between 1 and 5 stars.";
  }

  const trimmedTitle = input.title.trim();
  if (trimmedTitle.length > MAX_REVIEW_TITLE_LENGTH) {
    fieldErrors.title = `Headline must not exceed ${MAX_REVIEW_TITLE_LENGTH} characters.`;
  }

  const trimmedComment = input.comment.trim();
  if (trimmedComment.length < MIN_REVIEW_COMMENT_LENGTH) {
    fieldErrors.comment = `Please write at least ${MIN_REVIEW_COMMENT_LENGTH} characters describing your experience.`;
  } else if (trimmedComment.length > MAX_REVIEW_COMMENT_LENGTH) {
    fieldErrors.comment = `Review comment must not exceed ${MAX_REVIEW_COMMENT_LENGTH} characters.`;
  }

  const imageError = validateReviewImageFiles(
    input.files ?? [],
    input.retainedImages?.length ?? 0
  );
  if (imageError) {
    fieldErrors.images = imageError;
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors, payload: null };
  }

  return {
    fieldErrors: {},
    payload: {
      rating: input.rating,
      title: trimmedTitle || null,
      comment: trimmedComment,
    },
  };
}

export function parseReviewError(error: unknown): string {
  if (isApiClientError(error)) {
    if (error.isNetworkError) {
      return "Unable to reach the reviews service. Please check your connection and try again.";
    }

    if (error.status === 401) {
      return "Please sign in to manage your product review.";
    }

    if (error.code === "ACCOUNT_SUSPENDED") {
      return (
        error.message ||
        "Your account is currently suspended and cannot submit or modify reviews."
      );
    }

    if (error.code === "REVIEW_NOT_ELIGIBLE") {
      return "Only customers who have received this piece in a delivered order can submit a review.";
    }

    if (error.code === "REVIEW_ALREADY_EXISTS") {
      return "You have already submitted a review for this product. You can edit or delete your existing review.";
    }

    if (error.code === "REVIEW_NOT_FOUND") {
      return "This review could not be found or was already removed.";
    }

    if (error.code === "PRODUCT_NOT_FOUND") {
      return "This product is currently unavailable for reviews.";
    }

    if (error.code === "INVALID_IMAGE_FILE" || error.code === "INVALID_JSON") {
      return (
        error.message ||
        "Please select valid JPEG, PNG, WebP, or AVIF photos up to 5 MB each."
      );
    }

    if (error.code === "IMAGE_UPLOAD_FAILED") {
      return "Could not upload your review photos right now. Please try again.";
    }

    if (error.code === "MEDIA_STORAGE_NOT_CONFIGURED") {
      return "Photo uploads are temporarily unavailable. You can still submit your review without photos.";
    }

    if (error.code === "RATE_LIMIT_EXCEEDED" || error.status === 429) {
      return "Too many review updates submitted briefly. Please wait a moment and try again.";
    }

    if (error.code === "VALIDATION_ERROR") {
      const firstDetail = error.details[0];
      if (
        typeof firstDetail?.message === "string" &&
        firstDetail.message.trim()
      ) {
        return firstDetail.message.trim();
      }
    }

    if (error.message.trim()) {
      return error.message.trim();
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }

  return "Something went wrong with your review request. Please try again.";
}

export function formatReviewDate(iso: string | null | undefined): string {
  if (!iso) {
    return "";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function getReviewStatusMeta(status: ReviewStatus): {
  label: string;
  variant: SemanticBadgeVariant;
} {
  switch (status) {
    case "approved":
      return { label: "Approved", variant: "success" };
    case "pending":
      return { label: "Pending Review", variant: "warning" };
    case "rejected":
      return { label: "Not Published", variant: "destructive" };
    default:
      return { label: status, variant: "outline" };
  }
}
