"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { resolveCategoryBannerImages } from "@/lib/catalog-query";
import { localizePath, type MarketCountry } from "@/lib/market";
import { cn } from "@/lib/utils";
import type { CategoryDetail } from "@/types/catalog";
import { Container } from "@/components/ui/container";
import { ResponsiveBannerImage } from "@/components/ui/responsive-banner-image";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "@/components/catalog/breadcrumbs";

export interface CategoryBannerHeaderProps {
  category: CategoryDetail;
  breadcrumbItems: BreadcrumbItem[];
  country: MarketCountry;
}

export function CategoryBannerHeader({
  category,
  breadcrumbItems,
  country,
}: CategoryBannerHeaderProps) {
  const bannerImages = resolveCategoryBannerImages(category);
  const [failedUrls, setFailedUrls] = useState<string[]>([]);
  const imgRef = useRef<HTMLImageElement>(null);

  const desktopImageUrl =
    bannerImages.desktopImageUrl &&
    !failedUrls.includes(bannerImages.desktopImageUrl)
      ? bannerImages.desktopImageUrl
      : null;
  const mobileImageUrl =
    bannerImages.mobileImageUrl &&
    !failedUrls.includes(bannerImages.mobileImageUrl)
      ? bannerImages.mobileImageUrl
      : null;

  const hasDesktop = Boolean(desktopImageUrl);
  const hasMobile = Boolean(mobileImageUrl);
  const hasAnyImage = hasDesktop || hasMobile;

  const recordFailedUrl = (url: string | null) => {
    if (!url) {
      return;
    }
    setFailedUrls((prev) => (prev.includes(url) ? prev : [...prev, url]));
  };

  const handleImageError = () => {
    const isDesktopViewport =
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 768px)").matches;
    recordFailedUrl(isDesktopViewport ? desktopImageUrl : mobileImageUrl);
  };

  // Catch images that already failed during SSR before client hydration.
  useEffect(() => {
    const img = imgRef.current;
    if (!img || !img.complete || img.naturalWidth > 0) {
      return;
    }

    const isDesktopViewport = window.matchMedia("(min-width: 768px)").matches;
    const failedUrl = isDesktopViewport ? desktopImageUrl : mobileImageUrl;
    if (!failedUrl) {
      return;
    }

    queueMicrotask(() => {
      setFailedUrls((prev) =>
        prev.includes(failedUrl) ? prev : [...prev, failedUrl]
      );
    });
  }, [desktopImageUrl, mobileImageUrl]);

  const description = category.description?.trim() || null;

  // Responsive layout mode classes for the single unified header section.
  const sectionClassName = cn(
    "relative w-full border-b",
    // Mobile (<768px)
    hasMobile
      ? "flex aspect-square min-h-[340px] flex-col justify-end overflow-hidden border-border/75 bg-primary"
      : "border-border bg-surface-subtle/55",
    // Desktop (>=768px)
    hasDesktop
      ? "md:flex md:aspect-[4/1] md:min-h-0 md:flex-col md:justify-center md:overflow-hidden md:border-border/75 md:bg-primary"
      : "md:block md:aspect-auto md:min-h-0 md:overflow-visible md:border-border md:bg-surface-subtle/55"
  );

  const scrimClassName = cn(
    "pointer-events-none absolute inset-0",
    hasMobile && hasDesktop
      ? "bg-gradient-to-t from-primary/80 via-primary/35 via-45% to-transparent md:from-primary/65 md:via-primary/45 md:to-primary/35"
      : hasDesktop
        ? "hidden md:block md:bg-gradient-to-t md:from-primary/65 md:via-primary/45 md:to-primary/35"
        : "block bg-gradient-to-t from-primary/80 via-primary/35 via-45% to-transparent md:hidden"
  );

  const containerPaddingClassName = cn(
    "relative z-10",
    hasMobile ? "py-7 sm:py-9" : "py-8 sm:py-10",
    hasDesktop ? "md:py-6 lg:py-8" : "md:py-10 lg:py-12"
  );

  const headingClassName = cn(
    "font-editorial text-3xl leading-[1.08] tracking-[-0.015em] sm:text-4xl",
    hasMobile
      ? "text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
      : "text-foreground",
    hasDesktop
      ? "md:text-white md:drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)] lg:text-5xl"
      : "md:text-foreground md:drop-shadow-none lg:text-[2.75rem]"
  );

  const descriptionClassName = cn(
    "max-w-xl text-sm leading-relaxed sm:text-base",
    hasMobile
      ? "text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.24)]"
      : "max-w-2xl text-muted-foreground",
    hasDesktop
      ? "md:max-w-xl md:text-white/90 md:drop-shadow-[0_1px_2px_rgba(0,0,0,0.24)]"
      : "md:max-w-2xl md:text-muted-foreground md:drop-shadow-none"
  );

  const subcategoryPillClassName = cn(
    "inline-flex min-h-9 items-center rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2",
    hasMobile
      ? "border-white/25 bg-primary/45 text-white backdrop-blur-sm hover:border-white hover:bg-white hover:text-primary focus-visible:ring-white/60"
      : "border-border bg-card text-foreground hover:border-accent/40 hover:bg-accent-soft hover:text-accent-soft-foreground focus-visible:ring-ring/40",
    hasDesktop
      ? "md:border-white/25 md:bg-primary/45 md:text-white md:backdrop-blur-sm md:hover:border-white md:hover:bg-white md:hover:text-primary md:focus-visible:ring-white/60"
      : "md:border-border md:bg-card md:text-foreground md:backdrop-blur-none md:hover:border-accent/40 md:hover:bg-accent-soft md:hover:text-accent-soft-foreground md:focus-visible:ring-ring/40"
  );

  return (
    <>
      {/* Clean Top Breadcrumb Bar */}
      <div className="border-b border-border/70 bg-surface-subtle/40">
        <Container className="py-2.5 sm:py-3">
          <Breadcrumbs items={breadcrumbItems} />
        </Container>
      </div>

      <section aria-label={category.name} className={sectionClassName}>
        {hasAnyImage ? (
          <>
            <ResponsiveBannerImage
              imageUrl={desktopImageUrl}
              mobileImageUrl={mobileImageUrl}
              alt=""
              sizes="100vw"
              desktopWidth={1600}
              desktopHeight={400}
              mobileWidth={800}
              mobileHeight={800}
              isLcp
              strictViewport
              imgRef={imgRef}
              onError={handleImageError}
            />

            {/* Soft Scrim for High-Contrast Editorial Readability */}
            <div aria-hidden="true" className={scrimClassName} />
          </>
        ) : null}

        <Container className={containerPaddingClassName}>
          <div className="mx-auto flex max-w-2xl flex-col items-center space-y-3.5 text-center">
            <h1 className={headingClassName}>{category.name}</h1>

            {description ? (
              <p className={descriptionClassName}>{description}</p>
            ) : null}

            {category.subcategories.length > 0 ? (
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {category.subcategories.map((sub) => (
                  <Link
                    key={sub.id}
                    href={localizePath(`/categories/${sub.slug}`, country)}
                    className={subcategoryPillClassName}
                  >
                    {sub.name}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </Container>
      </section>
    </>
  );
}
