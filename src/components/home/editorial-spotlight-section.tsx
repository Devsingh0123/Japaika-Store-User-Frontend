import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getHomepagePromoBanners } from "@/lib/api/server-catalog";
import { resolveSafeCtaHref, type SafeCtaHref } from "@/lib/homepage";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { cn } from "@/lib/utils";
import type { BannerItem } from "@/types/banner";
import { Container } from "@/components/ui/container";
import { ResponsiveBannerImage } from "@/components/ui/responsive-banner-image";

const PROMO_CTA_CLASS =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40";

function PromoCtaLink({
  cta,
  label,
}: {
  cta: SafeCtaHref;
  label: string;
}) {
  if (cta.isExternal) {
    return (
      <a
        href={cta.href}
        target="_blank"
        rel="noopener noreferrer"
        className={PROMO_CTA_CLASS}
      >
        <span>{label}</span>
        <ArrowRight aria-hidden="true" className="size-4" />
      </a>
    );
  }

  return (
    <Link href={cta.href} className={PROMO_CTA_CLASS}>
      <span>{label}</span>
      <ArrowRight aria-hidden="true" className="size-4" />
    </Link>
  );
}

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
  const cta: SafeCtaHref | null = rawCta
    ? {
        ...rawCta,
        href: rawCta.isExternal
          ? rawCta.href
          : localizePath(rawCta.href, country),
      }
    : null;
  const ctaLabel = banner.ctaLabel?.trim() || "Explore Collection";
  const bannerAlt = banner.altText?.trim() || banner.title;
  const badgeText = banner.badgeText?.trim() || null;
  const subtitle = banner.subtitle?.trim() || null;
  const hasMobileArtwork = Boolean(banner.mobileImageUrl?.trim());

  const mediaAspectClass = single
    ? cn(
        hasMobileArtwork ? "aspect-[4/5]" : "aspect-[16/9]",
        "md:aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:min-h-[380px]"
      )
    : cn(
        hasMobileArtwork ? "aspect-[4/5]" : "aspect-[16/9]",
        "md:aspect-[16/9]"
      );

  return (
    <article
      className={cn(
        "group overflow-hidden rounded-2xl border border-border/80 bg-surface-subtle/60 shadow-[0_16px_42px_-32px_rgba(26,35,50,0.2)] transition-shadow duration-300 hover:shadow-[0_22px_52px_-30px_rgba(26,35,50,0.24)]",
        !single && "flex h-full flex-col"
      )}
    >
      <div
        className={cn(
          single
            ? "grid grid-cols-1 md:grid-cols-12 md:items-stretch"
            : "flex flex-1 flex-col"
        )}
      >
        <div
          className={cn(
            "relative w-full overflow-hidden bg-surface-warm",
            single && "md:col-span-6",
            mediaAspectClass
          )}
        >
          <ResponsiveBannerImage
            imageUrl={banner.imageUrl}
            mobileImageUrl={banner.mobileImageUrl}
            alt={bannerAlt}
            desktopWidth={1600}
            desktopHeight={600}
            mobileWidth={800}
            mobileHeight={1000}
            sizes={
              single
                ? "(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 58vw"
                : "(max-width: 767px) 100vw, 50vw"
            }
            isLcp={false}
            className="transition-transform duration-500 ease-out group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        </div>

        <div
          className={cn(
            "flex flex-col bg-surface-subtle/40",
            single
              ? "justify-center p-6 sm:p-9 md:col-span-6 lg:col-span-5 lg:p-12 xl:p-14"
              : "flex-1 justify-between p-6 sm:p-8"
          )}
        >
          <div>
            {badgeText ? (
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-accent/25 bg-accent-soft/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-soft-foreground">
                <span
                  aria-hidden="true"
                  className="size-1.5 shrink-0 rotate-45 bg-accent"
                />
                <span>{badgeText}</span>
              </div>
            ) : null}

            <h2
              className={cn(
                "font-editorial leading-[1.1] tracking-[-0.015em] text-foreground",
                badgeText && "mt-3.5",
                single ? "text-3xl sm:text-4xl" : "text-2xl sm:text-[1.85rem]"
              )}
            >
              {banner.title}
            </h2>

            {subtitle ? (
              <p
                className={cn(
                  "mt-3.5 leading-relaxed text-muted-foreground",
                  single ? "max-w-md text-sm sm:text-[15px]" : "text-sm"
                )}
              >
                {subtitle}
              </p>
            ) : null}
          </div>

          {cta ? (
            <div className={cn(single ? "mt-7" : "mt-6 pt-1")}>
              <PromoCtaLink cta={cta} label={ctaLabel} />
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

/**
 * Showcases up to 2 active admin-configured promotional banners (`homepage_promo`).
 * Returns `null` when none are active so no empty vertical space is left on the homepage.
 */
export async function EditorialSpotlightSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const promoResult = await getHomepagePromoBanners();
  const banners = promoResult.isUnavailable
    ? []
    : promoResult.items.slice(0, 2);

  if (banners.length === 0) {
    return null;
  }

  const single = banners.length === 1;

  return (
    <section
      aria-label="Promotional highlights"
      className="bg-background py-14 lg:py-20"
    >
      <Container>
        {single ? (
          <PromoBannerCard banner={banners[0]} single country={country} />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8">
            {banners.map((banner) => (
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
