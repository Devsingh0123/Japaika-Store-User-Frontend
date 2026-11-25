import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/lib/site";

export interface BrandLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  preload?: boolean;
  href?: string;
}

const sizeMap = {
  sm: {
    emblemClass: "size-8",
    emblemPx: 32,
    wordmarkClass: "h-6 w-[77px]",
    wordmarkWidth: 77,
    wordmarkHeight: 24,
  },
  md: {
    emblemClass: "size-9 sm:size-10",
    emblemPx: 40,
    wordmarkClass: "h-6 w-[77px] sm:h-7 sm:w-[89px]",
    wordmarkWidth: 89,
    wordmarkHeight: 28,
  },
  lg: {
    emblemClass: "size-11",
    emblemPx: 44,
    wordmarkClass: "h-8 w-[102px]",
    wordmarkWidth: 102,
    wordmarkHeight: 32,
  },
} as const;

export function BrandLogo({
  className,
  size = "md",
  preload = false,
  href = "/",
}: BrandLogoProps) {
  const dimensions = sizeMap[size];
  const imageLoadProps = preload
    ? { preload: true as const }
    : { loading: "eager" as const };

  return (
    <Link
      href={href}
      aria-label={`${siteConfig.name} — Home`}
      className={cn(
        "group inline-flex shrink-0 items-center gap-2 rounded-md py-0.5 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
        className
      )}
    >
      <Image
        src={siteConfig.brandAssets.emblem}
        alt=""
        aria-hidden="true"
        width={dimensions.emblemPx}
        height={dimensions.emblemPx}
        {...imageLoadProps}
        className={cn(
          dimensions.emblemClass,
          "shrink-0 object-contain transition-transform duration-200 group-hover:scale-[1.03]"
        )}
      />
      <Image
        src={siteConfig.brandAssets.wordmark}
        alt=""
        aria-hidden="true"
        width={dimensions.wordmarkWidth}
        height={dimensions.wordmarkHeight}
        {...imageLoadProps}
        className={cn(dimensions.wordmarkClass, "shrink-0 object-contain")}
      />
    </Link>
  );
}
