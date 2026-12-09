"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageSquarePlus,
  Pencil,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { getReviewStatusMeta, parseReviewError } from "@/lib/api/reviews.api";
import { buildLoginHref } from "@/lib/auth-helpers";
import { localizePath, type MarketCountry } from "@/lib/market";
import { cn } from "@/lib/utils";
import { useAuthSession } from "@/hooks/use-auth";
import {
  useCreateProductReviewMutation,
  useGlobalReviewsQuery,
  useMyProductReviewStatusQuery,
  useProductReviewsQuery,
  useUpdateReviewMutation,
} from "@/hooks/use-reviews";
import type { ProductDetail } from "@/types/catalog";
import type {
  RatingDistribution,
  ReviewFormSubmitValues,
  ReviewSortOption,
} from "@/types/review";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";
import { ReviewCard } from "@/components/reviews/review-card";
import { ReviewForm } from "@/components/reviews/review-form";
import { StarRatingDisplay } from "@/components/reviews/star-rating";

export interface ProductReviewsSectionProps {
  product: Pick<ProductDetail, "id" | "name" | "slug" | "ratingSummary">;
  country: MarketCountry;
}

const EMPTY_DISTRIBUTION: RatingDistribution = {
  "5": 0,
  "4": 0,
  "3": 0,
  "2": 0,
  "1": 0,
};

const STAR_ROWS = [5, 4, 3, 2, 1] as const;

export function ProductReviewsSection({
  product,
  country,
}: ProductReviewsSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { status: authStatus } = useAuthSession();
  const isAuthenticated = authStatus === "authenticated";

  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<ReviewSortOption>("newest");
  const [selectedRating, setSelectedRating] = useState<number | undefined>(
    undefined
  );
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [withImages, setWithImages] = useState(false);

  const [formMode, setFormMode] = useState<"closed" | "create" | "edit">(
    "closed"
  );
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const productReviewsQuery = useProductReviewsQuery(product.slug, {
    page,
    limit: 6,
    sort,
    ...(selectedRating !== undefined ? { rating: selectedRating } : {}),
    ...(verifiedOnly ? { verifiedOnly: true } : {}),
    ...(withImages ? { withImages: true } : {}),
  });

  const globalReviewsQuery = useGlobalReviewsQuery({
    excludeProductSlug: product.slug,
    limit: 6,
    sort: "newest",
  });

  const myStatusQuery = useMyProductReviewStatusQuery(
    product.slug,
    isAuthenticated
  );

  const createMutation = useCreateProductReviewMutation(product.slug);
  const updateMutation = useUpdateReviewMutation();

  const summary = productReviewsQuery.data?.summary ??
    product.ratingSummary ?? {
      averageRating: 0,
      totalReviews: 0,
      distribution: EMPTY_DISTRIBUTION,
    };
  const distribution = summary.distribution ?? EMPTY_DISTRIBUTION;
  const reviews = productReviewsQuery.data?.items ?? [];
  const pagination = productReviewsQuery.data?.pagination ?? {
    page: 1,
    limit: 6,
    totalItems: 0,
    totalPages: 0,
  };

  const myStatus = myStatusQuery.data;
  const ownReview = myStatus?.review ?? null;
  const ownStatusMeta = ownReview ? getReviewStatusMeta(ownReview.status) : null;

  const hasActiveFilters =
    selectedRating !== undefined ||
    verifiedOnly ||
    withImages ||
    sort !== "newest";

  const loginHref = buildLoginHref(
    localizePath(`/products/${product.slug}#reviews`, country),
    country
  );

  async function handleCreateSubmit(
    values: ReviewFormSubmitValues
  ): Promise<boolean> {
    setActionError(null);
    setFeedbackMessage(null);
    try {
      await createMutation.mutateAsync({
        payload: {
          rating: values.rating,
          title: values.title,
          comment: values.comment,
        },
        files: values.files,
      });
      setFormMode("closed");
      setFeedbackMessage(
        "Thank you for sharing your review. It is now pending moderation and will appear publicly once approved."
      );
      return true;
    } catch (error) {
      setActionError(parseReviewError(error));
      return false;
    }
  }

  async function handleUpdateSubmit(
    values: ReviewFormSubmitValues
  ): Promise<boolean> {
    if (!ownReview) {
      return false;
    }
    setActionError(null);
    setFeedbackMessage(null);
    try {
      await updateMutation.mutateAsync({
        reviewId: ownReview.id,
        payload: {
          rating: values.rating,
          title: values.title,
          comment: values.comment,
          images: values.retainedImages.length > 0 ? values.retainedImages : null,
        },
        files: values.files,
      });
      setFormMode("closed");
      setFeedbackMessage(
        "Your review was updated and moved back to Pending Review for re-moderation."
      );
      return true;
    } catch (error) {
      setActionError(parseReviewError(error));
      return false;
    }
  }

  function handleResetFilters() {
    setSelectedRating(undefined);
    setVerifiedOnly(false);
    setWithImages(false);
    setSort("newest");
    setPage(1);
  }

  const globalData = globalReviewsQuery.data;
  const globalItems = globalData?.items ?? [];
  const globalGridClass =
    globalItems.length === 1
      ? "grid-cols-1"
      : globalItems.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3";

  return (
    <>
      <section
        id="reviews"
        aria-labelledby="pdp-reviews-heading"
        className="scroll-mt-24 border-t border-border/75 bg-surface-subtle/40 py-12 lg:py-16"
      >
        <Container>
          <div className="mx-auto w-full max-w-[1320px] space-y-8">
            {/* Section Header */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2
                id="pdp-reviews-heading"
                className="font-editorial text-2xl tracking-tight text-foreground sm:text-3xl"
              >
                Ratings &amp; Reviews
              </h2>

              {summary.totalReviews > 0 ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3.5 py-1.5 text-xs font-medium text-foreground tabular-nums">
                  <StarRatingDisplay rating={summary.averageRating} size="xs" />
                  <span className="font-semibold">
                    {summary.averageRating.toFixed(1)}
                  </span>
                  <span className="text-muted-foreground">
                    ({summary.totalReviews}{" "}
                    {summary.totalReviews === 1 ? "review" : "reviews"})
                  </span>
                </div>
              ) : null}
            </div>

            {/* Unified 3-Zone Rating Overview & Action Banner */}
            <div className="rounded-2xl border border-border/80 bg-card p-6 sm:p-7">
              <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-0">
                {/* Zone 1: Overall Score */}
                <div className="space-y-2 lg:col-span-3 lg:pr-7">
                  <p className="font-editorial text-5xl leading-none text-foreground tabular-nums sm:text-[3.5rem]">
                    {summary.totalReviews > 0
                      ? summary.averageRating.toFixed(1)
                      : "—"}
                  </p>
                  <StarRatingDisplay
                    rating={summary.averageRating}
                    size="md"
                  />
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {summary.totalReviews > 0
                      ? `Based on ${summary.totalReviews} verified ${summary.totalReviews === 1 ? "review" : "reviews"}`
                      : "No approved reviews yet"}
                  </p>
                </div>

                {/* Zone 2: Star Distribution Bars */}
                <div
                  aria-label="Filter reviews by star rating"
                  className="space-y-1.5 border-y border-border/75 py-5 lg:col-span-5 lg:border-x lg:border-y-0 lg:px-7 lg:py-0"
                >
                  {STAR_ROWS.map((star) => {
                    const count =
                      distribution[String(star) as keyof RatingDistribution] ??
                      0;
                    const percent =
                      summary.totalReviews > 0
                        ? Math.round((count / summary.totalReviews) * 100)
                        : 0;
                    const isSelected = selectedRating === star;

                    return (
                      <button
                        key={star}
                        type="button"
                        disabled={summary.totalReviews === 0}
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedRating((prev) =>
                            prev === star ? undefined : star
                          );
                          setPage(1);
                        }}
                        className={cn(
                          "flex min-h-7 w-full items-center gap-3 rounded-lg px-2 py-0.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:cursor-default disabled:opacity-55",
                          isSelected
                            ? "bg-accent-soft text-accent-soft-foreground ring-1 ring-accent/35"
                            : "hover:bg-surface-subtle/80"
                        )}
                      >
                        <span className="inline-flex w-9 shrink-0 items-center gap-1 font-medium tabular-nums">
                          <span>{star}</span>
                          <Star
                            aria-hidden="true"
                            className="size-3 fill-accent text-accent"
                          />
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-border/75">
                          <div
                            className="h-full rounded-full bg-accent transition-all duration-300"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <span className="w-7 shrink-0 text-right text-muted-foreground tabular-nums">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Zone 3: Verified Patron Review Action */}
                <div className="lg:col-span-4 lg:pl-7">
                  {authStatus === "checking" ? (
                    <div className="space-y-2.5">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-10 w-36 rounded-lg" />
                    </div>
                  ) : !isAuthenticated ? (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <h3 className="text-sm font-semibold text-foreground">
                          Received this piece?
                        </h3>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          Sign in to share a verified review and help fellow
                          patrons with your experience.
                        </p>
                      </div>
                      <Link
                        href={loginHref}
                        className={cn(
                          buttonVariants({ variant: "default", size: "default" }),
                          "min-h-10 gap-2 rounded-xl"
                        )}
                      >
                        <MessageSquarePlus
                          aria-hidden="true"
                          className="size-4"
                        />
                        <span>Sign in to Review</span>
                      </Link>
                    </div>
                  ) : myStatusQuery.isPending ? (
                    <div className="space-y-2.5">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-10 w-36 rounded-lg" />
                    </div>
                  ) : myStatusQuery.isError ? (
                    <StatusBanner variant="warning">
                      Unable to check your review eligibility right now.
                    </StatusBanner>
                  ) : ownReview ? (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-foreground">
                            Your Review
                          </h3>
                          {ownStatusMeta ? (
                            <Badge variant={ownStatusMeta.variant}>
                              {ownStatusMeta.label}
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          {ownReview.status === "pending"
                            ? "Your review is awaiting moderation before public display."
                            : "Thank you for sharing your impressions of this piece."}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="default"
                        onClick={() => {
                          setActionError(null);
                          setFeedbackMessage(null);
                          setFormMode("edit");
                        }}
                        className="min-h-10 gap-2 rounded-xl"
                      >
                        <Pencil aria-hidden="true" className="size-3.5" />
                        <span>Edit Review</span>
                      </Button>
                    </div>
                  ) : myStatus?.canSubmitReview ? (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                          <CheckCircle2
                            aria-hidden="true"
                            className="size-3.5"
                          />
                          <span>Verified Delivered Purchase</span>
                        </div>
                        <h3 className="text-sm font-semibold text-foreground">
                          Share your experience
                        </h3>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          Tell fellow patrons about the craftsmanship,
                          packaging, and finish of your piece.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="default"
                        size="default"
                        onClick={() => {
                          setActionError(null);
                          setFeedbackMessage(null);
                          setFormMode("create");
                        }}
                        className="min-h-10 gap-2 rounded-xl"
                      >
                        <MessageSquarePlus
                          aria-hidden="true"
                          className="size-4"
                        />
                        <span>Write a Review</span>
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <ShieldCheck
                        aria-hidden="true"
                        className="mt-0.5 size-5 shrink-0 text-accent"
                      />
                      <div className="space-y-1">
                        <h3 className="text-sm font-semibold text-foreground">
                          Verified Buyer Reviews Only
                        </h3>
                        <p className="text-xs leading-relaxed text-muted-foreground">
                          To protect authenticity, reviews can be submitted
                          after an order containing this piece has been
                          delivered.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {feedbackMessage ? (
              <StatusBanner variant="success">{feedbackMessage}</StatusBanner>
            ) : null}

            {actionError && formMode === "closed" ? (
              <StatusBanner variant="error">{actionError}</StatusBanner>
            ) : null}

            {/* Filter Toolbar & Full-Width Editorial Reviews List */}
            {summary.totalReviews > 0 ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      variant={verifiedOnly ? "default" : "outline"}
                      size="sm"
                      aria-pressed={verifiedOnly}
                      onClick={() => {
                        setVerifiedOnly((prev) => !prev);
                        setPage(1);
                      }}
                      className="min-h-9 gap-1.5 rounded-full bg-card text-xs"
                    >
                      <CheckCircle2 aria-hidden="true" className="size-3.5" />
                      <span>Verified Only</span>
                    </Button>

                    <Button
                      type="button"
                      variant={withImages ? "default" : "outline"}
                      size="sm"
                      aria-pressed={withImages}
                      onClick={() => {
                        setWithImages((prev) => !prev);
                        setPage(1);
                      }}
                      className="min-h-9 gap-1.5 rounded-full bg-card text-xs"
                    >
                      <Camera aria-hidden="true" className="size-3.5" />
                      <span>With Photos</span>
                    </Button>

                    {selectedRating !== undefined ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRating(undefined);
                          setPage(1);
                        }}
                        className="inline-flex min-h-9 items-center gap-1 rounded-full border border-accent/35 bg-accent-soft px-3 text-xs font-medium text-accent-soft-foreground hover:bg-accent-soft/80"
                      >
                        <span>
                          {selectedRating}{" "}
                          {selectedRating === 1 ? "Star" : "Stars"}
                        </span>
                        <X aria-hidden="true" className="size-3.5" />
                      </button>
                    ) : null}

                    {hasActiveFilters ? (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="px-2 text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                      >
                        Reset
                      </button>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <label
                      htmlFor="pdp-reviews-sort"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Sort by
                    </label>
                    <select
                      id="pdp-reviews-sort"
                      value={sort}
                      onChange={(event) => {
                        setSort(event.target.value as ReviewSortOption);
                        setPage(1);
                      }}
                      className="h-9 rounded-lg border border-input bg-card px-3 text-xs font-medium text-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/25"
                    >
                      <option value="newest">Newest First</option>
                      <option value="highest">Highest Rating</option>
                      <option value="lowest">Lowest Rating</option>
                    </select>
                  </div>
                </div>

                {productReviewsQuery.isPending ? (
                  <div className="divide-y divide-border/75 overflow-hidden rounded-2xl border border-border/80 bg-card">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="p-6">
                        <Skeleton className="h-24 w-full rounded-xl" />
                      </div>
                    ))}
                  </div>
                ) : productReviewsQuery.isError ? (
                  <StatusBanner
                    variant="warning"
                    title="Could not load reviews"
                  >
                    <p>Please try refreshing customer reviews in a moment.</p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void productReviewsQuery.refetch()}
                      className="mt-2.5"
                    >
                      Retry
                    </Button>
                  </StatusBanner>
                ) : reviews.length === 0 ? (
                  <EmptyState
                    icon={<Star aria-hidden="true" className="size-6" />}
                    title="No reviews match these filters"
                    description="Try clearing the star or photo filter to view all customer reviews for this piece."
                    action={
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleResetFilters}
                      >
                        Show All Reviews
                      </Button>
                    }
                  />
                ) : (
                  <>
                    <motion.div
                      initial={
                        prefersReducedMotion ? false : { opacity: 0, y: 8 }
                      }
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.1 }}
                      transition={{
                        duration: 0.25,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="divide-y divide-border/75 overflow-hidden rounded-2xl border border-border/80 bg-card"
                    >
                      {reviews.map((review) => (
                        <ReviewCard
                          key={review.id}
                          review={review}
                          country={country}
                          layout="row"
                        />
                      ))}
                    </motion.div>

                    {pagination.totalPages > 1 ? (
                      <nav
                        aria-label="Product reviews pagination"
                        className="flex items-center justify-between gap-3 pt-1"
                      >
                        <p className="text-xs text-muted-foreground tabular-nums">
                          Page {pagination.page} of {pagination.totalPages} (
                          {pagination.totalItems} matching reviews)
                        </p>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={pagination.page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="min-h-9 gap-1 bg-card"
                          >
                            <ChevronLeft
                              aria-hidden="true"
                              className="size-4"
                            />
                            <span>Previous</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={pagination.page >= pagination.totalPages}
                            onClick={() =>
                              setPage((p) =>
                                Math.min(pagination.totalPages, p + 1)
                              )
                            }
                            className="min-h-9 gap-1 bg-card"
                          >
                            <span>Next</span>
                            <ChevronRight
                              aria-hidden="true"
                              className="size-4"
                            />
                          </Button>
                        </div>
                      </nav>
                    ) : null}
                  </>
                )}
              </div>
            ) : null}

            {/* Storewide Community Reviews Strip */}
            {globalItems.length > 0 ? (
              <div className="space-y-5 border-t border-border/75 pt-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="font-editorial text-xl tracking-tight text-foreground sm:text-2xl">
                      Customer Stories Across Our Collection
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Real reviews from verified customers across other pieces
                      in our collection.
                    </p>
                  </div>

                  {globalData?.summary &&
                  globalData.summary.totalReviews > 0 ? (
                    <Badge
                      variant="secondary"
                      className="gap-1.5 bg-card px-3 py-1"
                    >
                      <StarRatingDisplay
                        rating={globalData.summary.averageRating}
                        size="xs"
                      />
                      <span className="tabular-nums">
                        {globalData.summary.averageRating.toFixed(1)} storewide
                        ({globalData.summary.totalReviews})
                      </span>
                    </Badge>
                  ) : null}
                </div>

                <div className={cn("grid gap-5", globalGridClass)}>
                  {globalItems.map((review) => (
                    <ReviewCard
                      key={review.id}
                      review={review}
                      country={country}
                      showProductLink
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </Container>
      </section>

      {/* Write / Edit Review Dialog */}
      <Dialog
        open={formMode !== "closed"}
        onOpenChange={(open) => {
          if (!open) {
            setActionError(null);
            setFormMode("closed");
          }
        }}
      >
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-editorial text-xl font-medium">
              {formMode === "edit" ? "Edit Your Review" : "Write a Review"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {product.name}
            </DialogDescription>
          </DialogHeader>

          {formMode === "edit" && ownReview ? (
            <ReviewForm
              mode="edit"
              embedded
              productName={product.name}
              initialReview={ownReview}
              isSubmitting={updateMutation.isPending}
              submitError={actionError}
              onSubmit={handleUpdateSubmit}
              onCancel={() => {
                setActionError(null);
                setFormMode("closed");
              }}
            />
          ) : formMode === "create" ? (
            <ReviewForm
              mode="create"
              embedded
              productName={product.name}
              isSubmitting={createMutation.isPending}
              submitError={actionError}
              onSubmit={handleCreateSubmit}
              onCancel={() => {
                setActionError(null);
                setFormMode("closed");
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
