"use client";

import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, X } from "lucide-react";
import {
  MAX_REVIEW_COMMENT_LENGTH,
  MAX_REVIEW_IMAGES,
  MAX_REVIEW_TITLE_LENGTH,
  MIN_REVIEW_COMMENT_LENGTH,
  REVIEW_IMAGE_ACCEPT,
  validateReviewForm,
  validateReviewImageFiles,
  type ReviewFormField,
} from "@/lib/api/reviews.api";
import { cn } from "@/lib/utils";
import type {
  CustomerOwnReview,
  ReviewFormSubmitValues,
  ReviewImage,
} from "@/types/review";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBanner } from "@/components/ui/status-banner";
import { StarRatingInput } from "@/components/reviews/star-rating";

export interface ReviewFormProps {
  mode: "create" | "edit";
  productName: string;
  initialReview?: CustomerOwnReview | null;
  isSubmitting: boolean;
  submitError?: string | null;
  embedded?: boolean;
  onSubmit: (values: ReviewFormSubmitValues) => Promise<boolean>;
  onCancel?: () => void;
}

interface PendingPhotoItem {
  id: string;
  file: File;
  previewUrl: string;
}

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function ReviewForm({
  mode,
  productName,
  initialReview,
  isSubmitting,
  submitError,
  embedded = false,
  onSubmit,
  onCancel,
}: ReviewFormProps) {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeObjectUrlsRef = useRef<Set<string>>(new Set());

  const [rating, setRating] = useState<number>(initialReview?.rating ?? 5);
  const [title, setTitle] = useState<string>(initialReview?.title ?? "");
  const [comment, setComment] = useState<string>(initialReview?.comment ?? "");
  const [retainedImages, setRetainedImages] = useState<ReviewImage[]>(
    () => initialReview?.images ?? []
  );
  const [selectedPhotos, setSelectedPhotos] = useState<PendingPhotoItem[]>([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<ReviewFormField, string>>
  >({});

  useEffect(() => {
    const objectUrls = activeObjectUrlsRef.current;
    return () => {
      for (const url of objectUrls) {
        URL.revokeObjectURL(url);
      }
      objectUrls.clear();
    };
  }, []);

  const commentLength = comment.trim().length;
  const totalPhotosCount = retainedImages.length + selectedPhotos.length;
  const remainingSlots = Math.max(0, MAX_REVIEW_IMAGES - totalPhotosCount);

  function addDeviceFiles(incomingFiles: File[]) {
    if (incomingFiles.length === 0) {
      return;
    }

    const validationError = validateReviewImageFiles(
      incomingFiles,
      totalPhotosCount
    );
    if (validationError) {
      setFieldErrors((prev) => ({ ...prev, images: validationError }));
      return;
    }

    const nextItems: PendingPhotoItem[] = incomingFiles.map((file, idx) => {
      const previewUrl = URL.createObjectURL(file);
      activeObjectUrlsRef.current.add(previewUrl);
      return {
        id: `${file.name}-${file.size}-${Date.now()}-${idx}`,
        file,
        previewUrl,
      };
    });

    setSelectedPhotos((prev) => [...prev, ...nextItems]);
    setFieldErrors((prev) => ({ ...prev, images: undefined }));
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = "";
    addDeviceFiles(picked);
  }

  function handleRemoveRetainedImage(urlToRemove: string) {
    setRetainedImages((prev) => prev.filter((img) => img.url !== urlToRemove));
    setFieldErrors((prev) => ({ ...prev, images: undefined }));
  }

  function handleRemoveSelectedPhoto(idToRemove: string) {
    setSelectedPhotos((prev) => {
      const target = prev.find((item) => item.id === idToRemove);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        activeObjectUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((item) => item.id !== idToRemove);
    });
    setFieldErrors((prev) => ({ ...prev, images: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const files = selectedPhotos.map((item) => item.file);
    const { fieldErrors: nextErrors, payload } = validateReviewForm({
      rating,
      title,
      comment,
      retainedImages,
      files,
    });

    if (!payload) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    await onSubmit({
      rating: payload.rating,
      title: payload.title ?? null,
      comment: payload.comment,
      retainedImages: retainedImages.map((img) => ({
        url: img.url,
        ...(img.altText ? { altText: img.altText } : {}),
      })),
      files,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={cn(
        "space-y-4",
        !embedded && "rounded-2xl border border-border bg-card p-5 sm:p-6"
      )}
    >
      {!embedded ? (
        <div className="space-y-1">
          <h3 className="text-base font-semibold text-foreground sm:text-lg">
            {mode === "edit"
              ? `Update your review for ${productName}`
              : `Write a review for ${productName}`}
          </h3>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {mode === "edit"
              ? "Saving changes will return your review to Pending Review status until re-approved by our team."
              : "Your verified-buyer review is moderated before appearing publicly on the storefront."}
          </p>
        </div>
      ) : null}

      {submitError ? (
        <StatusBanner variant="error">{submitError}</StatusBanner>
      ) : null}

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold tracking-wide text-foreground uppercase">
          Your Rating
        </label>
        <StarRatingInput
          value={rating}
          onChange={(next) => {
            setRating(next);
            if (fieldErrors.rating) {
              setFieldErrors((prev) => ({ ...prev, rating: undefined }));
            }
          }}
          disabled={isSubmitting}
          error={fieldErrors.rating}
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor={`review-title-${mode}`}
          className="block text-xs font-semibold tracking-wide text-foreground uppercase"
        >
          Headline{" "}
          <span className="font-normal normal-case text-muted-foreground">
            (Optional)
          </span>
        </label>
        <Input
          id={`review-title-${mode}`}
          type="text"
          value={title}
          maxLength={MAX_REVIEW_TITLE_LENGTH}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.title)}
          onChange={(event) => {
            setTitle(event.target.value);
            if (fieldErrors.title) {
              setFieldErrors((prev) => ({ ...prev, title: undefined }));
            }
          }}
          placeholder="Summarize your impression in a few words"
        />
        {fieldErrors.title ? (
          <p role="alert" className="text-xs text-destructive">
            {fieldErrors.title}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor={`review-comment-${mode}`}
            className="block text-xs font-semibold tracking-wide text-foreground uppercase"
          >
            Your Review
          </label>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {commentLength}/{MAX_REVIEW_COMMENT_LENGTH}
          </span>
        </div>
        <textarea
          id={`review-comment-${mode}`}
          rows={4}
          value={comment}
          maxLength={MAX_REVIEW_COMMENT_LENGTH}
          disabled={isSubmitting}
          aria-invalid={Boolean(fieldErrors.comment)}
          onChange={(event) => {
            setComment(event.target.value);
            if (fieldErrors.comment) {
              setFieldErrors((prev) => ({ ...prev, comment: undefined }));
            }
          }}
          placeholder={`Share details about craftsmanship, certification, or packaging (at least ${MIN_REVIEW_COMMENT_LENGTH} characters)`}
          className={cn(
            "flex min-h-28 w-full rounded-lg border border-input bg-card px-3.5 py-2.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-50",
            fieldErrors.comment &&
              "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20"
          )}
        />
        {fieldErrors.comment ? (
          <p role="alert" className="text-xs text-destructive">
            {fieldErrors.comment}
          </p>
        ) : null}
      </div>

      {/* Direct Device Photo Uploads */}
      <div className="space-y-3 border-t border-border/75 pt-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label
            htmlFor={fileInputId}
            className="block text-xs font-semibold tracking-wide text-foreground uppercase"
          >
            Photos{" "}
            <span className="font-normal normal-case text-muted-foreground">
              (Optional)
            </span>
          </label>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {totalPhotosCount}/{MAX_REVIEW_IMAGES} selected
          </span>
        </div>

        <input
          ref={fileInputRef}
          id={fileInputId}
          type="file"
          multiple
          accept={REVIEW_IMAGE_ACCEPT}
          disabled={isSubmitting || remainingSlots === 0}
          onChange={handleFileInputChange}
          className="sr-only"
        />

        {remainingSlots > 0 ? (
          <div
            onDragOver={(event) => {
              event.preventDefault();
              if (!isSubmitting) {
                setIsDraggingOver(true);
              }
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDraggingOver(false);
              if (isSubmitting) {
                return;
              }
              const dropped = Array.from(event.dataTransfer.files);
              addDeviceFiles(dropped);
            }}
            className={cn(
              "flex flex-col items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3.5 transition-colors sm:flex-row",
              isDraggingOver
                ? "border-accent bg-accent-soft/50"
                : "border-border bg-surface-subtle/50"
            )}
          >
            <div className="flex items-center gap-3 text-left">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <ImagePlus aria-hidden="true" className="size-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-foreground">
                  Upload photos from your device
                </p>
                <p className="text-[11px] text-muted-foreground">
                  JPEG, PNG, WebP, or AVIF · Up to {MAX_REVIEW_IMAGES} photos,
                  max 5 MB each
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => fileInputRef.current?.click()}
              className="min-h-10 w-full shrink-0 gap-1.5 sm:w-auto"
            >
              <ImagePlus aria-hidden="true" className="size-3.5" />
              <span>Choose Photos</span>
            </Button>
          </div>
        ) : null}

        {retainedImages.length > 0 || selectedPhotos.length > 0 ? (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
            {retainedImages.map((img, idx) => (
              <div
                key={img.url}
                className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-surface-warm"
              >
                <Image
                  src={img.url}
                  alt={img.altText?.trim() || `Existing review photo ${idx + 1}`}
                  fill
                  unoptimized
                  sizes="112px"
                  className="object-cover"
                />
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleRemoveRetainedImage(img.url)}
                  aria-label={`Remove existing photo ${idx + 1}`}
                  className="absolute top-1.5 right-1.5 inline-flex size-7 items-center justify-center rounded-full bg-primary/85 text-primary-foreground shadow-sm transition-colors hover:bg-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
                >
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              </div>
            ))}

            {selectedPhotos.map((photo) => (
              <div
                key={photo.id}
                className="group relative aspect-square overflow-hidden rounded-xl border border-accent/40 bg-surface-warm"
              >
                <Image
                  src={photo.previewUrl}
                  alt={photo.file.name}
                  fill
                  unoptimized
                  sizes="112px"
                  className="object-cover"
                />
                <span className="pointer-events-none absolute inset-x-1 bottom-1 truncate rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white tabular-nums">
                  {formatFileSize(photo.file.size)}
                </span>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleRemoveSelectedPhoto(photo.id)}
                  aria-label={`Remove ${photo.file.name}`}
                  className="absolute top-1.5 right-1.5 inline-flex size-7 items-center justify-center rounded-full bg-primary/85 text-primary-foreground shadow-sm transition-colors hover:bg-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
                >
                  <X aria-hidden="true" className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {fieldErrors.images ? (
          <p role="alert" className="text-xs text-destructive">
            {fieldErrors.images}
          </p>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="min-h-11 gap-2 px-5 text-sm font-semibold"
        >
          {isSubmitting ? (
            <>
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              <span>{mode === "edit" ? "Updating…" : "Submitting…"}</span>
            </>
          ) : (
            <span>
              {mode === "edit" ? "Save Review Changes" : "Submit Review"}
            </span>
          )}
        </Button>

        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={isSubmitting}
            onClick={onCancel}
            className="min-h-11 px-4 text-sm"
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  );
}
