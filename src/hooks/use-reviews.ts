"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isApiClientError } from "@/lib/api/axios";
import { reviewsApi } from "@/lib/api/reviews.api";
import { queryKeys } from "@/lib/query/query-keys";
import type {
  CreateReviewPayload,
  GlobalReviewsQueryParams,
  MyReviewsQueryParams,
  ProductReviewsQueryParams,
  UpdateReviewPayload,
} from "@/types/review";

export function useProductReviewsQuery(
  slug: string,
  params: ProductReviewsQueryParams = {},
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: queryKeys.reviews.productList(slug, params),
    queryFn: ({ signal }) => reviewsApi.getProductReviews(slug, params, signal),
    enabled: Boolean(slug) && (options?.enabled ?? true),
    staleTime: 60_000,
  });
}

export function useGlobalReviewsQuery(
  params: GlobalReviewsQueryParams = {},
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: queryKeys.reviews.globalList(params),
    queryFn: ({ signal }) => reviewsApi.getGlobalReviews(params, signal),
    enabled: options?.enabled ?? true,
    staleTime: 60_000,
  });
}

export function useMyProductReviewStatusQuery(slug: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.reviews.myProductStatus(slug),
    queryFn: ({ signal }) => reviewsApi.getMyProductReviewStatus(slug, signal),
    enabled: Boolean(slug) && enabled,
    staleTime: 30_000,
    retry: (failureCount, error) => {
      if (
        isApiClientError(error) &&
        (error.status === 401 || error.status === 403 || error.status === 404)
      ) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

export function useMyReviewsQuery(
  params: MyReviewsQueryParams = {},
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.reviews.myList(params),
    queryFn: ({ signal }) => reviewsApi.getMyReviews(params, signal),
    enabled,
    staleTime: 30_000,
  });
}

export function useCreateProductReviewMutation(slug: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      payload,
      files,
    }: {
      payload: CreateReviewPayload;
      files?: readonly File[];
    }) => reviewsApi.createProductReview(slug, payload, files),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.myProductStatus(slug),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.all,
      });
    },
  });
}

export function useUpdateReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      reviewId,
      payload,
      files,
    }: {
      reviewId: string;
      payload: UpdateReviewPayload;
      files?: readonly File[];
    }) => reviewsApi.updateReview(reviewId, payload, files),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.all,
      });
    },
  });
}

export function useDeleteReviewMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reviewId: string) => reviewsApi.deleteReview(reviewId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.all,
      });
    },
  });
}
