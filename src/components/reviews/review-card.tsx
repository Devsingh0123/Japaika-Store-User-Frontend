"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Pencil, Trash2 } from "lucide-react";
import { getReviewStatusMeta } from "@/lib/api/reviews.api";
import { localizePath, type MarketCountry } from "@/lib/market";
import { cn } from "@/lib/utils";
import type {
  CustomerOwnReview,
  PublicReviewItem,
  ReviewImage,
} from "@/types/review";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StarRatingDisplay } from "@/components/reviews/star-rating";

export interface ReviewCardProps {
  review: PublicReviewItem | CustomerOwnReview;
  country: MarketCountry;
  layout?: "card" | "row";
  showProductLink?: boolean;
  showStatusBadge?: boolean;
  onEdit?: () => void;
  onDelete?: () => Promise<void> | void;
  isDeleting?: boolean;
  className?: string;
}

function getReviewerInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return (name.trim().slice(0, 2) || "JP").toUpperCase();
}

function isOwnReview(
  review: PublicReviewItem | CustomerOwnReview
): review is CustomerOwnReview {
  return "status" in review;
}

export function ReviewCard({
  review,
  country,
  layout = "card",
  showProductLink = false,
  showStatusBadge = false,
  onEdit,
  onDelete,
  isDeleting = false,
  className,
}: ReviewCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<ReviewImage | null>(null);
  const [brokenUrls, setBrokenUrls] = useState<Record<string, true>>({});

  const statusMeta =
    showStatusBadge && isOwnReview(review)
      ? getReviewStatusMeta(review.status)
      : null;

  const visibleImages = review.images.filter((img) => !brokenUrls[img.url]);

  const actionControls =
    onEdit || onDelete ? (
      <div className="flex flex-wrap items-center gap-1.5">
        {onEdit && !confirmDelete ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onEdit}
            disabled={isDeleting}
            className="min-h-8 gap-1.5 px-2.5 text-xs"
          >
            <Pencil aria-hidden="true" className="size-3.5" />
            <span>Edit</span>
          </Button>
        ) : null}

        {onDelete ? (
          !confirmDelete ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmDelete(true)}
              disabled={isDeleting}
              className="min-h-8 gap-1.5 px-2.5 text-xs text-destructive hover:bg-destructive-soft hover:text-destructive"
            >
              <Trash2 aria-hidden="true" className="size-3.5" />
              <span>Delete</span>
            </Button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-destructive/30 bg-destructive-soft/75 px-2.5 py-1">
              <span className="text-[11px] font-medium text-foreground">
                Delete?
              </span>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={isDeleting}
                onClick={async () => {
                  await onDelete();
                  setConfirmDelete(false);
                }}
                className="h-7 px-2 text-xs"
              >
                {isDeleting ? "Deleting…" : "Confirm"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isDeleting}
                onClick={() => setConfirmDelete(false)}
                className="h-7 px-2 text-xs"
              >
                Keep
              </Button>
            </div>
          )
        ) : null}
      </div>
    ) : null;

  const photoStrip =
    visibleImages.length > 0 ? (
      <div className="flex flex-wrap gap-2 pt-1">
        {visibleImages.map((img, idx) => (
          <button
            key={`${img.url}-${idx}`}
            type="button"
            onClick={() => setLightboxImage(img)}
            aria-label={
              img.altText?.trim() ||
              `View review photo ${idx + 1} by ${review.reviewerName}`
            }
            className="relative size-16 overflow-hidden rounded-xl border border-border/85 bg-surface-subtle transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 sm:size-[72px]"
          >
            <Image
              src={img.url}
              alt={
                img.altText?.trim() ||
                `Review photo ${idx + 1} by ${review.reviewerName}`
              }
              fill
              unoptimized
              loading="lazy"
              sizes="72px"
              onError={() =>
                setBrokenUrls((prev) => ({ ...prev, [img.url]: true }))
              }
              className="object-cover"
            />
          </button>
        ))}
      </div>
    ) : null;

  return (
    <>
      {layout === "row" ? (
        <article
          className={cn(
            "grid grid-cols-1 gap-4 px-5 py-6 sm:px-7 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8",
            className
          )}
        >
          {/* Left Patron Identity Column */}
          <div className="flex flex-row items-center justify-between gap-3 lg:flex-col lg:items-start lg:justify-start lg:gap-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-warm text-xs font-semibold text-primary"
              >
                {getReviewerInitials(review.reviewerName)}
              </span>
              <p className="truncate text-sm font-semibold text-foreground">
                {review.reviewerName}
              </p>
            </div>

            {review.isVerifiedPurchase ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-[11px] font-medium text-success">
                <CheckCircle2 aria-hidden="true" className="size-3" />
                <span>Verified Buyer</span>
              </span>
            ) : null}
          </div>

          {/* Right Review Narrative Column */}
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StarRatingDisplay rating={review.rating} size="sm" />
                {statusMeta ? (
                  <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                ) : null}
              </div>
              {actionControls}
            </div>

            {showProductLink && review.product ? (
              <p className="text-xs text-muted-foreground">
                Reviewed piece:{" "}
                <Link
                  href={localizePath(
                    `/products/${review.product.slug}`,
                    country
                  )}
                  className="font-medium text-primary underline-offset-4 hover:text-accent hover:underline"
                >
                  {review.product.name}
                </Link>
              </p>
            ) : null}

            <div className="space-y-1.5">
              {review.title ? (
                <h3 className="text-base font-semibold leading-snug text-foreground">
                  {review.title}
                </h3>
              ) : null}
              <p className="max-w-[70ch] whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {review.comment}
              </p>
            </div>

            {photoStrip}
          </div>
        </article>
      ) : (
        <article
          className={cn(
            "flex flex-col justify-between gap-4 rounded-2xl border border-border/80 bg-card p-5 sm:p-6",
            className
          )}
        >
          <div className="space-y-3">
            {/* Header Row: Stars, Verified / Status Badges, Action Buttons */}
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <StarRatingDisplay rating={review.rating} size="sm" />

                {review.isVerifiedPurchase ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-[11px] font-medium text-success">
                    <CheckCircle2 aria-hidden="true" className="size-3" />
                    <span>Verified Buyer</span>
                  </span>
                ) : null}

                {statusMeta ? (
                  <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                ) : null}
              </div>

              {actionControls}
            </div>

            {/* Product Link (Global & Account contexts) */}
            {showProductLink && review.product ? (
              <p className="text-xs text-muted-foreground">
                Reviewed piece:{" "}
                <Link
                  href={localizePath(
                    `/products/${review.product.slug}`,
                    country
                  )}
                  className="font-medium text-primary underline-offset-4 hover:text-accent hover:underline"
                >
                  {review.product.name}
                </Link>
              </p>
            ) : null}

            {/* Headline & Comment */}
            <div className="space-y-1.5">
              {review.title ? (
                <h3 className="text-base font-semibold leading-snug text-foreground">
                  {review.title}
                </h3>
              ) : null}
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                {review.comment}
              </p>
            </div>

            {photoStrip}
          </div>

          {/* Reviewer Footer */}
          <footer className="flex items-center gap-2.5 border-t border-border/65 pt-3 text-xs text-muted-foreground">
            <span
              aria-hidden="true"
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface-warm text-[11px] font-semibold text-primary"
            >
              {getReviewerInitials(review.reviewerName)}
            </span>
            <p className="truncate font-medium text-foreground">
              {review.reviewerName}
            </p>
          </footer>
        </article>
      )}

      {/* Photo Lightbox */}
      <Dialog
        open={Boolean(lightboxImage)}
        onOpenChange={(open) => {
          if (!open) {
            setLightboxImage(null);
          }
        }}
      >
        <DialogContent className="p-4 sm:max-w-2xl">
          <DialogHeader className="pr-8">
            <DialogTitle className="truncate text-sm font-medium text-muted-foreground">
              {lightboxImage?.altText?.trim() ||
                `Photo shared by ${review.reviewerName}`}
            </DialogTitle>
          </DialogHeader>
          {lightboxImage ? (
            <div className="relative h-[60vh] max-h-[520px] w-full overflow-hidden rounded-xl bg-surface-subtle">
              <Image
                src={lightboxImage.url}
                alt={
                  lightboxImage.altText?.trim() ||
                  `Photo shared by ${review.reviewerName}`
                }
                fill
                unoptimized
                sizes="(max-width: 768px) 92vw, 640px"
                className="object-contain"
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
