"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type TouchEvent,
} from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Gem,
  Maximize2,
  Play,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import { formatMediaDuration } from "@/lib/product-detail";
import type { ProductMediaItem } from "@/types/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
  orientation: "vertical" | "horizontal";
  onSelect: (index: number) => void;
}

function GalleryThumbnailList({
  media,
  productName,
  activeIndex,
  orientation,
  onSelect,
}: GalleryThumbnailListProps) {
  const isVertical = orientation === "vertical";
  const imageSizes = isVertical ? "80px" : "64px";

  return (
    <div
      aria-label={
        isVertical
          ? "Product media thumbnails"
          : "Mobile product media thumbnails"
      }
      className={
        isVertical
          ? "hidden max-h-[560px] w-20 shrink-0 flex-col gap-2.5 overflow-y-auto md:flex"
          : "no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1 md:hidden"
      }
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
              "relative shrink-0 overflow-hidden rounded-xl border bg-surface-warm/60 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              isVertical ? "aspect-square w-full p-1.5" : "size-16 p-1",
              isSelected
                ? "border-accent ring-2 ring-accent/25"
                : "border-border/80 hover:border-foreground/30"
            )}
          >
            {thumbUrl ? (
              <div className="relative h-full w-full overflow-hidden rounded-lg bg-white">
                <Image
                  src={thumbUrl}
                  alt=""
                  fill
                  loading={index === 0 ? "eager" : "lazy"}
                  unoptimized={!isNextOptimizedImageUrl(thumbUrl)}
                  sizes={imageSizes}
                  className="object-contain"
                />
              </div>
            ) : (
              <div className="flex h-full w-full items-center justify-center rounded-lg bg-surface-subtle text-muted-foreground">
                <Film
                  aria-hidden="true"
                  className={isVertical ? "size-5" : "size-4"}
                />
              </div>
            )}

            {item.mediaType === "video" ? (
              <span
                className={cn(
                  "absolute inset-x-1 bottom-1 flex items-center justify-center gap-0.5 rounded bg-primary/85 px-1 py-0.5 font-medium text-primary-foreground",
                  isVertical ? "text-[10px]" : "text-[9px]"
                )}
              >
                <Play
                  aria-hidden="true"
                  className={cn(
                    "fill-current",
                    isVertical ? "size-2.5" : "size-2"
                  )}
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
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);

  const touchStartXRef = useRef<number | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);

  const mediaCount = media.length;
  const safeIndex = mediaCount > 0 ? Math.min(activeIndex, mediaCount - 1) : 0;
  const activeItem = media[safeIndex] ?? null;

  const goToIndex = useCallback(
    (index: number) => {
      if (mediaCount === 0) {
        return;
      }
      const nextIndex = (index + mediaCount) % mediaCount;
      setActiveIndex(nextIndex);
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

  const closeLightbox = useCallback(() => {
    setLightboxOpen(false);
    setIsZoomed(false);
    queueMicrotask(() => expandButtonRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!lightboxOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeLightbox();
      } else if (event.key === "ArrowRight" && mediaCount > 1) {
        goToIndex(safeIndex + 1);
      } else if (event.key === "ArrowLeft" && mediaCount > 1) {
        goToIndex(safeIndex - 1);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [lightboxOpen, safeIndex, mediaCount, goToIndex, closeLightbox]);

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
      <div className="overflow-hidden rounded-2xl border border-border/80 bg-surface-warm/60 p-6 sm:p-8">
        <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 rounded-xl bg-surface-subtle text-muted-foreground">
          <Gem aria-hidden="true" className="size-12 text-accent/70" />
          <span className="text-sm font-medium">{categoryName}</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-3.5 md:flex-row md:gap-4">
        {/* Desktop Vertical Thumbnail Rail (only when multiple assets exist) */}
        {mediaCount > 1 ? (
          <GalleryThumbnailList
            media={media}
            productName={productName}
            activeIndex={safeIndex}
            orientation="vertical"
            onSelect={goToIndex}
          />
        ) : null}

        {/* Main Studio Showcase Frame */}
        <div className="flex-1">
          <div
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className="relative overflow-hidden rounded-2xl border border-border/80 bg-surface-warm/55 p-3.5 sm:p-5"
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-white">
              {activeItem.mediaType === "video" ? (
                <video
                  key={activeItem.id}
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
                  className="group relative block h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-inset focus-visible:ring-ring/40"
                >
                  <Image
                    key={activeItem.id}
                    src={activeItem.mediaUrl}
                    alt={getMediaAlt(activeItem, productName, safeIndex)}
                    fill
                    {...(safeIndex === 0
                      ? { preload: true as const, loading: "eager" as const }
                      : { loading: "lazy" as const })}
                    unoptimized={!isNextOptimizedImageUrl(activeItem.mediaUrl)}
                    sizes="(max-width: 768px) 92vw, (max-width: 1200px) 52vw, 680px"
                    className={cn(
                      "object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]",
                      isOutOfStock && "opacity-80 grayscale-[15%]"
                    )}
                  />
                </button>
              )}
            </div>

            {/* Out of Stock Overlay Badge */}
            {isOutOfStock ? (
              <div className="pointer-events-none absolute left-6 top-6 z-10 sm:left-8 sm:top-8">
                <Badge className="bg-primary/90 text-primary-foreground backdrop-blur-xs">
                  Out of Stock
                </Badge>
              </div>
            ) : null}

            {/* Top-Right Counter & Expand Trigger */}
            <div className="absolute right-6 top-6 z-10 flex items-center gap-2 sm:right-8 sm:top-8">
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
                  ref={expandButtonRef}
                  type="button"
                  onClick={openLightbox}
                  aria-label="Expand image view"
                  className="inline-flex size-11 items-center justify-center rounded-full border border-border/80 bg-card/92 text-foreground shadow-xs backdrop-blur-xs transition-colors hover:border-foreground/30 hover:bg-card focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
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
                  className="absolute left-5 top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-card/90 text-foreground shadow-sm backdrop-blur-xs transition-colors hover:border-foreground/30 hover:bg-card focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:left-7"
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => goToIndex(safeIndex + 1)}
                  aria-label="Next media"
                  className="absolute right-5 top-1/2 z-10 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border/80 bg-card/90 text-foreground shadow-sm backdrop-blur-xs transition-colors hover:border-foreground/30 hover:bg-card focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:right-7"
                >
                  <ChevronRight aria-hidden="true" className="size-5" />
                </button>
              </>
            ) : null}
          </div>

          {/* Mobile Horizontal Snap Thumbnail Strip */}
          {mediaCount > 1 ? (
            <GalleryThumbnailList
              media={media}
              productName={productName}
              activeIndex={safeIndex}
              orientation="horizontal"
              onSelect={goToIndex}
            />
          ) : null}
        </div>
      </div>

      {/* Image Lightbox Modal */}
      {lightboxOpen && activeItem?.mediaType === "image" ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} image gallery viewer`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <p className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
                {productName}
              </p>
              {mediaCount > 1 ? (
                <p className="text-xs text-muted-foreground tabular-nums">
                  View {safeIndex + 1} of {mediaCount}
                </p>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsZoomed((prev) => !prev)}
                aria-pressed={isZoomed}
                className="min-h-11 px-3 sm:min-h-9"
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

              <Button
                ref={closeButtonRef}
                type="button"
                variant="ghost"
                size="icon-touch"
                onClick={closeLightbox}
                aria-label="Close image gallery"
              >
                <X aria-hidden="true" className="size-5" />
              </Button>
            </div>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8">
            <button
              type="button"
              onClick={() => setIsZoomed((prev) => !prev)}
              aria-label={isZoomed ? "Zoom out image" : "Zoom in image"}
              className={cn(
                "relative aspect-square w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-white transition-transform duration-300",
                isZoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in"
              )}
            >
              <Image
                src={activeItem.mediaUrl}
                alt={getMediaAlt(activeItem, productName, safeIndex)}
                fill
                unoptimized={!isNextOptimizedImageUrl(activeItem.mediaUrl)}
                sizes="90vw"
                className="object-contain p-4"
              />
            </button>

            {mediaCount > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => goToIndex(safeIndex - 1)}
                  aria-label="Previous image"
                  className="fixed left-4 top-1/2 z-20 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:left-6"
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => goToIndex(safeIndex + 1)}
                  aria-label="Next image"
                  className="fixed right-4 top-1/2 z-20 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:right-6"
                >
                  <ChevronRight aria-hidden="true" className="size-5" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
