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
  const hasBothImages = hasDesktop && hasMobile;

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

  const sectionClassName = cn(
    "relative w-full border-b bg-surface-subtle/55",
    // Mobile (<768px)
    hasMobile
      ? "aspect-square overflow-hidden border-border/75"
      : "border-border",
    // Desktop (>=768px)
    hasDesktop
      ? "md:aspect-[4/1] md:overflow-hidden md:border-border/75"
      : "md:aspect-auto md:overflow-visible md:border-border"
  );

  const fallbackContainerClassName = hasDesktop
    ? "py-8 sm:py-10 md:hidden"
    : hasMobile
      ? "hidden md:block md:py-10 lg:py-12"
      : "py-8 sm:py-10 lg:py-12";

  const fallbackTitleClassName =
    "font-editorial text-3xl leading-[1.08] tracking-[-0.015em] text-foreground sm:text-4xl lg:text-[2.75rem]";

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
            <h1 className="sr-only">{category.name}</h1>
            <ResponsiveBannerImage
              imageUrl={desktopImageUrl}
              mobileImageUrl={mobileImageUrl}
              alt={category.name}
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
          </>
        ) : null}

        {!hasBothImages ? (
          <Container className={fallbackContainerClassName}>
            <div className="mx-auto flex max-w-2xl flex-col items-center space-y-3.5 text-center">
              {hasAnyImage ? (
                <p aria-hidden="true" className={fallbackTitleClassName}>
                  {category.name}
                </p>
              ) : (
                <h1 className={fallbackTitleClassName}>{category.name}</h1>
              )}

              {description ? (
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {description}
                </p>
              ) : null}
            </div>
          </Container>
        ) : null}
      </section>

      {category.subcategories.length > 0 ? (
        <nav
          aria-label={`${category.name} subcategories`}
          className="border-b border-border/70 bg-surface-subtle/35"
        >
          <Container className="py-3">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {category.subcategories.map((sub) => (
                <Link
                  key={sub.id}
                  href={localizePath(`/categories/${sub.slug}`, country)}
                  className="inline-flex min-h-9 items-center rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent-soft-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  {sub.name}
                </Link>
              ))}
            </div>
          </Container>
        </nav>
      ) : null}
    </>
  );
}
