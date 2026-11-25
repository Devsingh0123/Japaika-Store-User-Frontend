import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getHomepagePromoBanners } from "@/lib/api/server-catalog";
import { resolveSafeCtaHref } from "@/lib/homepage";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { cn } from "@/lib/utils";
import type { BannerItem } from "@/types/banner";
import { Container } from "@/components/ui/container";
import { ResponsiveBannerImage } from "@/components/home/responsive-banner-image";

function PromoBannerCard({
  banner,
  single,
  country,
}: {
  banner: BannerItem;
  single: boolean;
  country: MarketCountry;
}) {
  const rawCta = resolveSafeCtaHref(banner.ctaUrl);
  const cta = rawCta
    ? {
        ...rawCta,
        href: rawCta.isExternal
          ? rawCta.href
          : localizePath(rawCta.href, country),
      }
    : null;
  const ctaLabel = banner.ctaLabel?.trim() || "Explore Now";
  const bannerAlt = banner.altText?.trim() || banner.title;

  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-2xl bg-primary text-primary-foreground",
        single
          ? "min-h-[320px] sm:min-h-[360px] lg:min-h-[420px]"
          : "min-h-[300px] sm:min-h-[340px]"
      )}
    >
      <ResponsiveBannerImage
        imageUrl={banner.imageUrl}
        mobileImageUrl={banner.mobileImageUrl}
        alt={bannerAlt}
        sizes={
          single
            ? "(max-width: 1600px) 100vw, 1600px"
            : "(max-width: 1024px) 100vw, 760px"
        }
        isLcp={false}
        className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />

      {/* Directional Neelam-Ink Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/92 via-primary/55 to-primary/15 lg:bg-gradient-to-r lg:from-primary/90 lg:via-primary/58 lg:to-primary/20"
      />

      <div
        className={cn(
          "relative z-10 flex h-full flex-col justify-end p-6 sm:p-8 lg:justify-center lg:p-12",
          single
            ? "min-h-[320px] sm:min-h-[360px] lg:min-h-[420px]"
            : "min-h-[300px] sm:min-h-[340px]"
        )}
      >
        <div className={cn("space-y-4", single ? "max-w-xl" : "max-w-md")}>
          {banner.badgeText ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-primary/55 px-3 py-1 text-xs font-medium text-gold backdrop-blur-xs">
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rotate-45 bg-gold"
              />
              <span>{banner.badgeText}</span>
            </div>
          ) : null}

          <h2
            className={cn(
              "font-heading font-normal leading-[1.08] text-primary-foreground",
              single
                ? "text-3xl sm:text-4xl lg:text-[2.75rem]"
                : "text-2xl sm:text-3xl"
            )}
          >
            {banner.title}
          </h2>

          {banner.subtitle ? (
            <p className="text-sm leading-relaxed text-primary-foreground/85 sm:text-base">
              {banner.subtitle}
            </p>
          ) : null}

          {cta ? (
            <div className="pt-1">
              {cta.isExternal ? (
                <a
                  href={cta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-gold px-6 text-sm font-semibold text-primary transition-colors hover:bg-gold-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/50"
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </a>
              ) : (
                <Link
                  href={cta.href}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-gold px-6 text-sm font-semibold text-primary transition-colors hover:bg-gold-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/50"
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export async function PromoBannerSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const { items, isUnavailable } = await getHomepagePromoBanners();

  if (isUnavailable || items.length === 0) {
    return null;
  }

  const visibleBanners = items.slice(0, 4);
  const isSingle = visibleBanners.length === 1;

  return (
    <section
      aria-label="Seasonal collections and promotions"
      className="border-t border-border bg-background py-12 lg:py-16"
    >
      <Container>
        {isSingle ? (
          <PromoBannerCard banner={visibleBanners[0]} single country={country} />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {visibleBanners.map((banner) => (
              <PromoBannerCard
                key={banner.id}
                banner={banner}
                single={false}
                country={country}
              />
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
