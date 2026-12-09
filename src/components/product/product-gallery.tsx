"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Gem,
  Maximize2,
  Play,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import { formatMediaDuration } from "@/lib/product-detail";
import type { ProductMediaItem } from "@/types/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ProductGalleryProps {
  media: ProductMediaItem[];
  productName: string;
  categoryName: string;
  isOutOfStock?: boolean;
}

function getMediaAlt(
  item: ProductMediaItem,
  productName: string,
  index: number
) {
  return item.altText?.trim() || `${productName} — view ${index + 1}`;
}

interface GalleryThumbnailListProps {
  media: ProductMediaItem[];
  productName: string;
  activeIndex: number;
  onSelect: (index: number) => void;
}

function GalleryThumbnailList({
  media,
  productName,
  activeIndex,
  onSelect,
}: GalleryThumbnailListProps) {
  return (
    <div
      aria-label="Product media thumbnails"
      className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-0.5 sm:mt-3 sm:gap-2.5"
    >
      {media.map((item, index) => {
        const isSelected = index === activeIndex;
        const thumbUrl =
          item.mediaType === "video" ? item.thumbnailUrl : item.mediaUrl;
        const duration = formatMediaDuration(item.durationSeconds);

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(index)}
            aria-label={`View ${getMediaAlt(item, productName, index)} (${index + 1} of ${media.length})`}
            aria-current={isSelected ? "true" : undefined}
            className={cn(
              "relative size-15 shrink-0 overflow-hidden rounded-xl border bg-surface-subtle transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 sm:size-[68px]",
              isSelected
                ? "border-accent opacity-100 shadow-xs"
                : "border-border/75 opacity-80 hover:border-foreground/35 hover:opacity-100"
            )}
          >
            {isSelected ? (
              <motion.span
                layoutId="gallery-thumb-active"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="pointer-events-none absolute inset-0 z-10 rounded-xl ring-2 ring-inset ring-accent"
              />
            ) : null}

            {thumbUrl ? (
              <Image
                src={thumbUrl}
                alt=""
                fill
                loading={index === 0 ? "eager" : "lazy"}
                unoptimized={!isNextOptimizedImageUrl(thumbUrl)}
                sizes="74px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-surface-subtle text-muted-foreground">
                <Film aria-hidden="true" className="size-4 sm:size-5" />
              </div>
            )}

            {item.mediaType === "video" ? (
              <span className="absolute inset-x-1 bottom-1 z-10 flex items-center justify-center gap-0.5 rounded bg-primary/85 px-1 py-0.5 text-[9px] font-medium text-primary-foreground sm:text-[10px]">
                <Play
                  aria-hidden="true"
                  className="size-2 fill-current sm:size-2.5"
                />
                {duration ? <span>{duration}</span> : null}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function ProductGallery({
  media,
  productName,
  categoryName,
  isOutOfStock = false,
}: ProductGalleryProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  const touchStartXRef = useRef<number | null>(null);

  const mediaCount = media.length;
  const safeIndex = mediaCount > 0 ? Math.min(activeIndex, mediaCount - 1) : 0;
  const activeItem = media[safeIndex] ?? null;

  const goToIndex = useCallback(
    (index: number) => {
      if (mediaCount === 0) {
        return;
      }
      setActiveIndex((index + mediaCount) % mediaCount);
      setIsZoomed(false);
    },
    [mediaCount]
  );

  const openLightbox = useCallback(() => {
    if (!activeItem || activeItem.mediaType !== "image") {
      return;
    }
    setIsZoomed(false);
    setLightboxOpen(true);
  }, [activeItem]);

  useEffect(() => {
    if (!lightboxOpen || mediaCount <= 1) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowRight") {
        goToIndex(safeIndex + 1);
      } else if (event.key === "ArrowLeft") {
        goToIndex(safeIndex - 1);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [lightboxOpen, safeIndex, mediaCount, goToIndex]);

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || mediaCount <= 1) {
      touchStartXRef.current = null;
      return;
    }

    const endX = event.changedTouches[0]?.clientX;
    if (endX === undefined) {
      touchStartXRef.current = null;
      return;
    }

    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) >= 40) {
      goToIndex(deltaX < 0 ? safeIndex + 1 : safeIndex - 1);
    }
  };

  if (mediaCount === 0) {
    return (
      <div className="mx-auto w-full max-w-[520px] lg:mx-0 lg:max-w-none">
        <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-2xl border border-border/75 bg-surface-subtle text-muted-foreground sm:rounded-3xl">
          <Gem aria-hidden="true" className="size-12 text-accent/70" />
          <span className="text-sm font-medium">{categoryName}</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto w-full max-w-[520px] lg:mx-0 lg:max-w-none">
        {/* Edge-to-Edge 1:1 Atelier Studio Stage */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="group/stage relative aspect-square w-full overflow-hidden rounded-2xl border border-border/75 bg-surface-subtle shadow-[0_24px_54px_-32px_rgba(26,35,50,0.22)] sm:rounded-3xl"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeItem.id}
              initial={prefersReducedMotion ? false : { opacity: 0.4 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0.4 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="h-full w-full"
            >
              {activeItem.mediaType === "video" ? (
                <video
                  controls
                  playsInline
                  preload="metadata"
                  poster={activeItem.thumbnailUrl ?? undefined}
                  aria-label={getMediaAlt(activeItem, productName, safeIndex)}
                  className="h-full w-full bg-primary object-contain"
                >
                  <source
                    src={activeItem.mediaUrl}
                    type={activeItem.mimeType ?? undefined}
                  />
                  Your browser does not support embedded product videos.
                </video>
              ) : (
                <button
                  type="button"
                  onClick={openLightbox}
                  aria-label={`Open full-screen view of ${getMediaAlt(activeItem, productName, safeIndex)}`}
                  className="relative block h-full w-full cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/40"
                >
                  <Image
                    src={activeItem.mediaUrl}
                    alt={getMediaAlt(activeItem, productName, safeIndex)}
                    fill
                    {...(safeIndex === 0
                      ? { preload: true as const, loading: "eager" as const }
                      : { loading: "lazy" as const })}
                    unoptimized={!isNextOptimizedImageUrl(activeItem.mediaUrl)}
                    sizes="(max-width: 768px) 92vw, (max-width: 1280px) 52vw, 680px"
                    className={cn(
                      "object-cover",
                      isOutOfStock && "opacity-80 grayscale-[15%]"
                    )}
                  />
                </button>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Out of Stock Overlay Badge */}
          {isOutOfStock ? (
            <div className="pointer-events-none absolute left-3.5 top-3.5 z-10 sm:left-4 sm:top-4">
              <Badge className="bg-primary/90 text-primary-foreground backdrop-blur-xs">
                Out of Stock
              </Badge>
            </div>
          ) : null}

          {/* Top-Right Counter & Expand Trigger */}
          <div className="absolute right-3.5 top-3.5 z-10 flex items-center gap-2 sm:right-4 sm:top-4">
            {mediaCount > 1 ? (
              <span
                aria-live="polite"
                className="rounded-full border border-border/80 bg-card/90 px-2.5 py-1 text-[11px] font-medium text-foreground tabular-nums backdrop-blur-xs"
              >
                {safeIndex + 1} / {mediaCount}
              </span>
            ) : null}

            {activeItem.mediaType === "image" ? (
              <button
                type="button"
                onClick={openLightbox}
                aria-label="Expand image view"
                className="inline-flex size-10 items-center justify-center rounded-full border border-border/80 bg-card/92 text-foreground shadow-xs backdrop-blur-xs transition-colors hover:border-foreground/30 hover:bg-card focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
              >
                <Maximize2 aria-hidden="true" className="size-4" />
              </button>
            ) : null}
          </div>

          {/* Prev / Next Gallery Arrows */}
          {mediaCount > 1 ? (
            <>
              <button
                type="button"
                onClick={() => goToIndex(safeIndex - 1)}
                aria-label="Previous media"
                className="absolute left-3 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-card/90 text-foreground shadow-sm backdrop-blur-xs transition-all hover:border-foreground/30 hover:bg-card focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 md:opacity-0 md:group-hover/stage:opacity-100 md:focus-visible:opacity-100 sm:left-4"
              >
                <ChevronLeft aria-hidden="true" className="size-5" />
              </button>
              <button
                type="button"
                onClick={() => goToIndex(safeIndex + 1)}
                aria-label="Next media"
                className="absolute right-3 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-card/90 text-foreground shadow-sm backdrop-blur-xs transition-all hover:border-foreground/30 hover:bg-card focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 md:opacity-0 md:group-hover/stage:opacity-100 md:focus-visible:opacity-100 sm:right-4"
              >
                <ChevronRight aria-hidden="true" className="size-5" />
              </button>
            </>
          ) : null}
        </div>

        {/* Unified Bottom Horizontal Thumbnail Strip (Images & Videos) */}
        {mediaCount > 1 ? (
          <GalleryThumbnailList
            media={media}
            productName={productName}
            activeIndex={safeIndex}
            onSelect={goToIndex}
          />
        ) : null}
      </div>

      {/* Lightbox Viewer via shadcn Dialog */}
      <Dialog
        open={lightboxOpen && activeItem?.mediaType === "image"}
        onOpenChange={(open) => {
          setLightboxOpen(open);
          if (!open) {
            setIsZoomed(false);
          }
        }}
      >
        <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
          <DialogHeader className="border-b border-border px-5 py-3.5 pr-12">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <DialogTitle className="truncate text-base font-semibold text-foreground sm:text-lg">
                  {productName}
                </DialogTitle>
                {mediaCount > 1 ? (
                  <DialogDescription className="text-xs text-muted-foreground tabular-nums">
                    View {safeIndex + 1} of {mediaCount}
                  </DialogDescription>
                ) : null}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsZoomed((prev) => !prev)}
                aria-pressed={isZoomed}
                className="min-h-9 shrink-0 gap-1.5 px-3"
              >
                {isZoomed ? (
                  <>
                    <ZoomOut aria-hidden="true" className="size-4" />
                    <span>Reset Zoom</span>
                  </>
                ) : (
                  <>
                    <ZoomIn aria-hidden="true" className="size-4" />
                    <span>Zoom</span>
                  </>
                )}
              </Button>
            </div>
          </DialogHeader>

          {activeItem?.mediaType === "image" ? (
            <div className="relative flex flex-1 items-center justify-center overflow-auto bg-surface-warm/45 p-4 sm:p-8">
              <AnimatePresence mode="wait" initial={false}>
                <motion.button
                  key={activeItem.id}
                  type="button"
                  initial={prefersReducedMotion ? false : { opacity: 0.4 }}
                  animate={{ opacity: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0.4 }}
                  transition={{ duration: 0.18 }}
                  onClick={() => setIsZoomed((prev) => !prev)}
                  aria-label={isZoomed ? "Zoom out image" : "Zoom in image"}
                  className={cn(
                    "relative aspect-square w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-white shadow-sm transition-transform duration-300",
                    isZoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
                  )}
                >
                  <Image
                    src={activeItem.mediaUrl}
                    alt={getMediaAlt(activeItem, productName, safeIndex)}
                    fill
                    unoptimized={!isNextOptimizedImageUrl(activeItem.mediaUrl)}
                    sizes="90vw"
                    className="object-cover"
                  />
                </motion.button>
              </AnimatePresence>

              {mediaCount > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => goToIndex(safeIndex - 1)}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-foreground shadow-md transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:left-5"
                  >
                    <ChevronLeft aria-hidden="true" className="size-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToIndex(safeIndex + 1)}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-foreground shadow-md transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:right-5"
                  >
                    <ChevronRight aria-hidden="true" className="size-5" />
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
