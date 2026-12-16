import Image, { getImageProps } from "next/image";
import { cn } from "@/lib/utils";
import { isNextOptimizedImageUrl } from "@/lib/homepage";

export interface ResponsiveBannerImageProps {
  imageUrl: string;
  mobileImageUrl: string | null;
  alt: string;
  sizes: string;
  desktopWidth?: number;
  desktopHeight?: number;
  mobileWidth?: number;
  mobileHeight?: number;
  isLcp?: boolean;
  className?: string;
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
  className,
}: ResponsiveBannerImageProps) {
  const hasDistinctMobile = Boolean(
    mobileImageUrl && mobileImageUrl.trim() && mobileImageUrl !== imageUrl
  );
  const canOptimizeDesktop = isNextOptimizedImageUrl(imageUrl);
  const canOptimizeMobile = hasDistinctMobile
    ? isNextOptimizedImageUrl(mobileImageUrl)
    : false;

  if (hasDistinctMobile && mobileImageUrl) {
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
        src: imageUrl,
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
        src: mobileImageUrl,
      });
      void _w;
      void _h;
      void _style;

      return (
        <picture className="block h-full w-full">
          <source
            media="(min-width: 768px)"
            srcSet={desktopSrcSet}
            sizes={sizes}
          />
          <img
            {...mobileRest}
            srcSet={mobileSrcSet}
            alt={alt}
            fetchPriority={isLcp ? "high" : undefined}
            decoding="async"
            className={cn(
              "absolute inset-0 h-full w-full object-cover object-center",
              className
            )}
          />
        </picture>
      );
    }

    return (
      <picture className="block h-full w-full">
        <source media="(min-width: 768px)" srcSet={imageUrl} />
        <img
          src={mobileImageUrl}
          alt={alt}
          loading={isLcp ? "eager" : "lazy"}
          fetchPriority={isLcp ? "high" : undefined}
          decoding="async"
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
      src={imageUrl}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized={!canOptimizeDesktop}
      {...(isLcp ? { preload: true } : { loading: "lazy" })}
      className={cn("object-cover object-center", className)}
    />
  );
}
