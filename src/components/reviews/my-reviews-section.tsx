"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Star } from "lucide-react";
import { parseReviewError } from "@/lib/api/reviews.api";
import { localizePath, type MarketCountry } from "@/lib/market";
import {
  useDeleteReviewMutation,
  useMyReviewsQuery,
  useUpdateReviewMutation,
} from "@/hooks/use-reviews";
import type { ReviewFormSubmitValues, ReviewStatus } from "@/types/review";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";
import { ReviewCard } from "@/components/reviews/review-card";
import { ReviewForm } from "@/components/reviews/review-form";

export interface MyReviewsSectionProps {
  country: MarketCountry;
}

const STATUS_FILTERS: ReadonlyArray<{
  value: ReviewStatus | undefined;
  label: string;
}> = [
  { value: undefined, label: "All" },
  { value: "approved", label: "Approved" },
  { value: "pending", label: "Pending Review" },
  { value: "rejected", label: "Not Published" },
];

export function MyReviewsSection({ country }: MyReviewsSectionProps) {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<ReviewStatus | undefined>(
    undefined
  );
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const myReviewsQuery = useMyReviewsQuery({
    page,
    limit: 10,
    ...(statusFilter ? { status: statusFilter } : {}),
  });

  const updateMutation = useUpdateReviewMutation();
  const deleteMutation = useDeleteReviewMutation();

  const items = myReviewsQuery.data?.items ?? [];
  const pagination = myReviewsQuery.data?.pagination ?? {
    page: 1,
    limit: 10,
    totalItems: 0,
    totalPages: 0,
  };

  async function handleUpdate(
    reviewId: string,
    values: ReviewFormSubmitValues
  ): Promise<boolean> {
    setActionError(null);
    setFeedback(null);
    try {
      await updateMutation.mutateAsync({
        reviewId,
        payload: {
          rating: values.rating,
          title: values.title,
          comment: values.comment,
          images: values.retainedImages.length > 0 ? values.retainedImages : null,
        },
        files: values.files,
      });
      setEditingReviewId(null);
      setFeedback(
        "Your review was updated and moved to Pending Review for re-moderation."
      );
      return true;
    } catch (error) {
      setActionError(parseReviewError(error));
      return false;
    }
  }

  async function handleDelete(reviewId: string) {
    setActionError(null);
    setFeedback(null);
    setDeletingReviewId(reviewId);
    try {
      await deleteMutation.mutateAsync(reviewId);
      if (editingReviewId === reviewId) {
        setEditingReviewId(null);
      }
      setFeedback("Your review has been deleted.");
    } catch (error) {
      setActionError(parseReviewError(error));
    } finally {
      setDeletingReviewId(null);
    }
  }

  return (
    <section aria-labelledby="account-reviews-heading" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h2
            id="account-reviews-heading"
            className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
          >
            My Reviews
          </h2>
          <p className="text-sm text-muted-foreground">
            Manage your submitted product reviews and check moderation status.
          </p>
        </div>

        {statusFilter !== undefined || items.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_FILTERS.map((filter) => {
              const isSelected = statusFilter === filter.value;
              return (
                <Button
                  key={filter.label}
                  type="button"
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setStatusFilter(filter.value);
                    setPage(1);
                    setEditingReviewId(null);
                  }}
                  className="min-h-9 rounded-full text-xs"
                >
                  {filter.label}
                </Button>
              );
            })}
          </div>
        ) : null}
      </div>

      {feedback ? <StatusBanner variant="success">{feedback}</StatusBanner> : null}

      {actionError && !editingReviewId ? (
        <StatusBanner variant="error">{actionError}</StatusBanner>
      ) : null}

      {myReviewsQuery.isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      ) : myReviewsQuery.isError ? (
        <StatusBanner variant="error" title="Unable to load your reviews">
          <p>{parseReviewError(myReviewsQuery.error)}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void myReviewsQuery.refetch()}
            className="mt-2.5"
          >
            Retry
          </Button>
        </StatusBanner>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Star aria-hidden="true" className="size-6" />}
          title={
            statusFilter
              ? "No reviews match this status"
              : "You haven't reviewed any products yet"
          }
          description={
            statusFilter
              ? "Try switching back to All to see your submitted reviews."
              : "Once an order is delivered, you can share a verified review directly from the product page or order details."
          }
          action={
            statusFilter ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setStatusFilter(undefined);
                  setPage(1);
                }}
              >
                Show All Reviews
              </Button>
            ) : (
              <Link
                href={localizePath("/products", country)}
                className={buttonVariants({ variant: "default", size: "lg" })}
              >
                <span>Explore Collection</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((review) =>
            editingReviewId === review.id ? (
              <ReviewForm
                key={review.id}
                mode="edit"
                productName={review.product?.name ?? "this product"}
                initialReview={review}
                isSubmitting={updateMutation.isPending}
                submitError={actionError}
                onSubmit={(payload) => handleUpdate(review.id, payload)}
                onCancel={() => {
                  setActionError(null);
                  setEditingReviewId(null);
                }}
              />
            ) : (
              <ReviewCard
                key={review.id}
                review={review}
                country={country}
                showProductLink
                showStatusBadge
                onEdit={() => {
                  setActionError(null);
                  setFeedback(null);
                  setEditingReviewId(review.id);
                }}
                onDelete={() => handleDelete(review.id)}
                isDeleting={deletingReviewId === review.id}
              />
            )
          )}

          {pagination.totalPages > 1 ? (
            <nav
              aria-label="My reviews pagination"
              className="flex items-center justify-between gap-3 pt-2"
            >
              <p className="text-xs text-muted-foreground tabular-nums">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.totalItems}{" "}
                {pagination.totalItems === 1 ? "review" : "reviews"})
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="min-h-9 gap-1"
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                  <span>Previous</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(pagination.totalPages, p + 1))
                  }
                  className="min-h-9 gap-1"
                >
                  <span>Next</span>
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </nav>
          ) : null}
        </div>
      )}
    </section>
  );
}
