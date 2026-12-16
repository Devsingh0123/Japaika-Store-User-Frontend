import type { Ref } from "react";
import Image, { getImageProps } from "next/image";
import { cn } from "@/lib/utils";
import { isNextOptimizedImageUrl } from "@/lib/homepage";

const TRANSPARENT_PIXEL =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

export interface ResponsiveBannerImageProps {
  imageUrl: string | null;
  mobileImageUrl: string | null;
  alt: string;
  sizes: string;
  desktopWidth?: number;
  desktopHeight?: number;
  mobileWidth?: number;
  mobileHeight?: number;
  isLcp?: boolean;
  strictViewport?: boolean;
  className?: string;
  pictureClassName?: string;
  imgRef?: Ref<HTMLImageElement>;
  onError?: () => void;
}

export function ResponsiveBannerImage({
  imageUrl,
  mobileImageUrl,
  alt,
  sizes,
  desktopWidth = 1600,
  desktopHeight = 800,
  mobileWidth = 800,
  mobileHeight = 1000,
  isLcp = false,
  strictViewport = false,
  className,
  pictureClassName,
  imgRef,
  onError,
}: ResponsiveBannerImageProps) {
  const desktopUrl = imageUrl?.trim() || null;
  const mobileUrl = mobileImageUrl?.trim() || null;
  const isDecorative = alt === "";

  // Strict viewport mode: only render/download the image configured for the active viewport.
  if (strictViewport) {
    if (!desktopUrl && !mobileUrl) {
      return null;
    }

    if (desktopUrl && !mobileUrl) {
      const canOptimize = isNextOptimizedImageUrl(desktopUrl);
      const desktopSrcSet = canOptimize
        ? getImageProps({
            alt,
            sizes,
            width: desktopWidth,
            height: desktopHeight,
            src: desktopUrl,
          }).props.srcSet
        : desktopUrl;

      return (
        <picture
          className={cn(
            "pointer-events-none absolute inset-0 hidden h-full w-full md:block",
            pictureClassName
          )}
        >
          <source
            media="(min-width: 768px)"
            srcSet={desktopSrcSet}
            sizes={canOptimize ? sizes : undefined}
          />
          <img
            ref={imgRef}
            src={TRANSPARENT_PIXEL}
            alt={alt}
            aria-hidden={isDecorative || undefined}
            loading={isLcp ? "eager" : "lazy"}
            fetchPriority={isLcp ? "high" : undefined}
            decoding="async"
            onError={onError}
            className={cn(
              "absolute inset-0 h-full w-full object-cover object-center",
              className
            )}
          />
        </picture>
      );
    }

    if (!desktopUrl && mobileUrl) {
      const canOptimize = isNextOptimizedImageUrl(mobileUrl);
      const mobileSrcSet = canOptimize
        ? getImageProps({
            alt,
            sizes,
            width: mobileWidth,
            height: mobileHeight,
            src: mobileUrl,
          }).props.srcSet
        : mobileUrl;

      return (
        <picture
          className={cn(
            "pointer-events-none absolute inset-0 block h-full w-full md:hidden",
            pictureClassName
          )}
        >
          <source
            media="(max-width: 767px)"
            srcSet={mobileSrcSet}
            sizes={canOptimize ? sizes : undefined}
          />
          <img
            ref={imgRef}
            src={TRANSPARENT_PIXEL}
            alt={alt}
            aria-hidden={isDecorative || undefined}
            loading={isLcp ? "eager" : "lazy"}
            fetchPriority={isLcp ? "high" : undefined}
            decoding="async"
            onError={onError}
            className={cn(
              "absolute inset-0 h-full w-full object-cover object-center",
              className
            )}
          />
        </picture>
      );
    }
  }

  const primaryUrl = desktopUrl ?? mobileUrl;
  if (!primaryUrl) {
    return null;
  }

  const hasDistinctMobile = Boolean(
    desktopUrl && mobileUrl && mobileUrl !== desktopUrl
  );
  const canOptimizeDesktop = isNextOptimizedImageUrl(primaryUrl);
  const canOptimizeMobile = hasDistinctMobile
    ? isNextOptimizedImageUrl(mobileUrl)
    : false;

  if (hasDistinctMobile && desktopUrl && mobileUrl) {
    if (canOptimizeDesktop && canOptimizeMobile) {
      const common = {
        alt,
        sizes,
        loading: isLcp ? ("eager" as const) : ("lazy" as const),
      };
      const {
        props: { srcSet: desktopSrcSet },
      } = getImageProps({
        ...common,
        width: desktopWidth,
        height: desktopHeight,
        src: desktopUrl,
      });
      const {
        props: {
          srcSet: mobileSrcSet,
          width: _w,
          height: _h,
          style: _style,
          ...mobileRest
        },
      } = getImageProps({
        ...common,
        width: mobileWidth,
        height: mobileHeight,
        src: mobileUrl,
      });
      void _w;
      void _h;
      void _style;

      return (
        <picture
          className={cn(
            "pointer-events-none absolute inset-0 block h-full w-full",
            pictureClassName
          )}
        >
          <source
            media="(min-width: 768px)"
            srcSet={desktopSrcSet}
            sizes={sizes}
          />
          <img
            ref={imgRef}
            {...mobileRest}
            srcSet={mobileSrcSet}
            alt={alt}
            aria-hidden={isDecorative || undefined}
            fetchPriority={isLcp ? "high" : undefined}
            decoding="async"
            onError={onError}
            className={cn(
              "absolute inset-0 h-full w-full object-cover object-center",
              className
            )}
          />
        </picture>
      );
    }

    return (
      <picture
        className={cn(
          "pointer-events-none absolute inset-0 block h-full w-full",
          pictureClassName
        )}
      >
        <source media="(min-width: 768px)" srcSet={desktopUrl} />
        <img
          ref={imgRef}
          src={mobileUrl}
          alt={alt}
          aria-hidden={isDecorative || undefined}
          loading={isLcp ? "eager" : "lazy"}
          fetchPriority={isLcp ? "high" : undefined}
          decoding="async"
          onError={onError}
          className={cn(
            "absolute inset-0 h-full w-full object-cover object-center",
            className
          )}
        />
      </picture>
    );
  }

  return (
    <Image
      ref={imgRef}
      src={primaryUrl}
      alt={alt}
      aria-hidden={isDecorative || undefined}
      fill
      sizes={sizes}
      unoptimized={!canOptimizeDesktop}
      onError={onError}
      {...(isLcp ? { preload: true } : { loading: "lazy" })}
      className={cn("object-cover object-center", className)}
    />
  );
}
