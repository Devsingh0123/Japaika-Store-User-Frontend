"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveSafeCtaHref } from "@/lib/homepage";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import type { BannerItem } from "@/types/banner";
import { Container } from "@/components/ui/container";
import { ResponsiveBannerImage } from "@/components/home/responsive-banner-image";

export interface HeroBannerCarouselProps {
  banners: BannerItem[];
  country?: MarketCountry;
}

const AUTOPLAY_INTERVAL_MS = 6500;
const SWIPE_THRESHOLD_PX = 48;

export function HeroBannerCarousel({
  banners,
  country = DEFAULT_COUNTRY,
}: HeroBannerCarouselProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const touchStartX = useRef<number | null>(null);

  const count = banners.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;
  const currentBanner = banners[safeIndex];
  const hasMultiple = count > 1;

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches);
    updatePreference();
    mediaQuery.addEventListener("change", updatePreference);
    return () => mediaQuery.removeEventListener("change", updatePreference);
  }, []);

  const goToSlide = useCallback(
    (nextIndex: number, announceChange = true) => {
      if (count <= 1) {
        return;
      }
      const normalized = ((nextIndex % count) + count) % count;
      setActiveIndex(normalized);
      if (announceChange) {
        const target = banners[normalized];
        setAnnouncement(
          `Showing banner ${normalized + 1} of ${count}: ${target.title}`
        );
      }
    },
    [banners, count]
  );

  const shouldAutoRotate =
    hasMultiple && !isPaused && !isHovered && !isFocused && !prefersReducedMotion;

  useEffect(() => {
    if (!shouldAutoRotate) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTOPLAY_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [shouldAutoRotate, count]);

  if (!currentBanner) {
    return null;
  }

  const rawCta = resolveSafeCtaHref(currentBanner.ctaUrl);
  const cta = rawCta
    ? {
        ...rawCta,
        href: rawCta.isExternal
          ? rawCta.href
          : localizePath(rawCta.href, country),
      }
    : null;
  const ctaLabel = currentBanner.ctaLabel?.trim() || "Explore Collection";

  return (
    <section
      aria-roledescription={hasMultiple ? "carousel" : undefined}
      aria-label="Storefront highlights"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      onKeyDown={(event) => {
        if (!hasMultiple) {
          return;
        }
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          goToSlide(safeIndex - 1, true);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          goToSlide(safeIndex + 1, true);
        }
      }}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (!hasMultiple || touchStartX.current === null) {
          return;
        }
        const deltaX =
          (event.changedTouches[0]?.clientX ?? touchStartX.current) -
          touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(deltaX) >= SWIPE_THRESHOLD_PX) {
          goToSlide(deltaX < 0 ? safeIndex + 1 : safeIndex - 1, true);
        }
      }}
      className="relative overflow-hidden bg-primary text-primary-foreground"
    >
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Full-Bleed Art-Directed Banner Media */}
      <div className="relative min-h-[500px] sm:min-h-[540px] lg:min-h-[600px]">
        {banners.map((banner, index) => {
          const isActive = index === safeIndex;
          const bannerAlt = banner.altText?.trim() || banner.title;

          return (
            <div
              key={banner.id}
              aria-hidden={!isActive || undefined}
              className={cn(
                "absolute inset-0 transition-opacity duration-500 ease-out motion-reduce:transition-none",
                isActive ? "opacity-100" : "pointer-events-none opacity-0"
              )}
            >
              <ResponsiveBannerImage
                imageUrl={banner.imageUrl}
                mobileImageUrl={banner.mobileImageUrl}
                alt={bannerAlt}
                sizes="100vw"
                isLcp={index === 0}
              />
            </div>
          );
        })}

        {/* Directional Neelam Ink Scrim for High-Contrast Editorial Readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/95 via-primary/78 via-60% to-primary/20 lg:bg-gradient-to-r lg:from-primary/92 lg:via-primary/62 lg:to-primary/15"
        />

        {/* Foreground Content */}
        <Container
          className={cn(
            "relative z-10 flex min-h-[500px] flex-col justify-end pt-12 sm:min-h-[540px] sm:pt-16 lg:min-h-[600px] lg:justify-center lg:py-20",
            hasMultiple ? "pb-20 sm:pb-24" : "pb-10 sm:pb-14"
          )}
        >
          <div className="max-w-2xl space-y-5">
            {currentBanner.badgeText ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-gold/45 bg-primary/75 px-3.5 py-1.5 text-xs font-medium text-gold backdrop-blur-xs">
                <span
                  aria-hidden="true"
                  className="size-1.5 shrink-0 rotate-45 bg-gold"
                />
                <span>{currentBanner.badgeText}</span>
              </div>
            ) : null}

            <h1 className="font-heading text-4xl font-normal leading-[1.06] tracking-tight text-primary-foreground sm:text-5xl lg:text-[3.85rem]">
              {currentBanner.title}
            </h1>

            {currentBanner.subtitle ? (
              <p className="max-w-xl text-base leading-relaxed text-primary-foreground/85 sm:text-lg">
                {currentBanner.subtitle}
              </p>
            ) : null}

            {cta ? (
              <div className="pt-1">
                {cta.isExternal ? (
                  <a
                    href={cta.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-gold px-7 text-sm font-semibold text-primary transition-colors hover:bg-gold-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/50"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </a>
                ) : (
                  <Link
                    href={cta.href}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-gold px-7 text-sm font-semibold text-primary transition-colors hover:bg-gold-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/50"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                )}
              </div>
            ) : null}
          </div>
        </Container>

        {/* Accessible Multi-Banner Control Bar */}
        {hasMultiple ? (
          <div className="absolute inset-x-0 bottom-4 z-20 sm:bottom-6">
            <Container className="flex items-center justify-between gap-4">
              {/* Segmented Slide Selectors */}
              <div
                role="group"
                aria-label="Banner slide navigation"
                className="flex items-center gap-1"
              >
                {banners.map((banner, index) => {
                  const isActive = index === safeIndex;
                  return (
                    <button
                      key={banner.id}
                      type="button"
                      onClick={() => goToSlide(index, true)}
                      aria-label={`Show banner ${index + 1} of ${count}: ${banner.title}`}
                      aria-current={isActive ? "true" : undefined}
                      className="inline-flex h-11 min-w-8 items-center px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    >
                      <span
                        className={cn(
                          "block h-1 rounded-full transition-all duration-300",
                          isActive
                            ? "w-8 bg-gold"
                            : "w-4 bg-primary-foreground/35 hover:bg-primary-foreground/60"
                        )}
                      />
                    </button>
                  );
                })}
                <span className="ml-2 text-xs font-medium text-primary-foreground/80 tabular-nums">
                  {safeIndex + 1} / {count}
                </span>
              </div>

              {/* Pause/Play & Prev/Next Touch Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPaused((prev) => !prev)}
                  aria-pressed={isPaused}
                  aria-label={
                    isPaused ? "Resume banner rotation" : "Pause banner rotation"
                  }
                  className="inline-flex size-11 items-center justify-center rounded-full border border-white/20 bg-primary/55 text-primary-foreground backdrop-blur-xs transition-colors hover:border-gold/60 hover:bg-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  {isPaused ? (
                    <Play aria-hidden="true" className="size-4" />
                  ) : (
                    <Pause aria-hidden="true" className="size-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => goToSlide(safeIndex - 1, true)}
                  aria-label="Previous banner"
                  className="inline-flex size-11 items-center justify-center rounded-full border border-white/20 bg-primary/55 text-primary-foreground backdrop-blur-xs transition-colors hover:border-gold/60 hover:bg-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </button>

                <button
                  type="button"
                  onClick={() => goToSlide(safeIndex + 1, true)}
                  aria-label="Next banner"
                  className="inline-flex size-11 items-center justify-center rounded-full border border-white/20 bg-primary/55 text-primary-foreground backdrop-blur-xs transition-colors hover:border-gold/60 hover:bg-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                >
                  <ChevronRight aria-hidden="true" className="size-4" />
                </button>
              </div>
            </Container>
          </div>
        ) : null}
      </div>
    </section>
  );
}
