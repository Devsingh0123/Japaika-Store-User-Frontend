import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Gem } from "lucide-react";
import {
  getBestSellerHomepageProducts,
  getFeaturedHomepageProducts,
  getHomepagePromoBanners,
  getNewestHomepageProducts,
} from "@/lib/api/server-catalog";
import { formatPrice } from "@/lib/format";
import {
  getProductCardViewModel,
  isNextOptimizedImageUrl,
  resolveSafeCtaHref,
  selectEditorialSpotlightProduct,
} from "@/lib/homepage";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { cn } from "@/lib/utils";
import type { BannerItem } from "@/types/banner";
import { Container } from "@/components/ui/container";
import { ResponsiveBannerImage } from "@/components/home/responsive-banner-image";

function SplitPromoCard({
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
    <article className="group overflow-hidden rounded-2xl border border-border/80 bg-surface-subtle/50">
      <div
        className={cn(
          "grid grid-cols-1",
          single && "lg:grid-cols-12"
        )}
      >
        <div
          className={cn(
            "relative aspect-[4/3] w-full overflow-hidden bg-surface-warm",
            single && "lg:col-span-7 lg:aspect-auto lg:min-h-[380px]"
          )}
        >
          <ResponsiveBannerImage
            imageUrl={banner.imageUrl}
            mobileImageUrl={banner.mobileImageUrl}
            alt={bannerAlt}
            sizes={
              single
                ? "(max-width: 1024px) 100vw, 58vw"
                : "(max-width: 1024px) 100vw, 50vw"
            }
            isLcp={false}
            className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        </div>

        <div
          className={cn(
            "flex flex-col justify-center p-7 sm:p-10 lg:p-12",
            single && "lg:col-span-5 lg:p-14"
          )}
        >
          {banner.badgeText ? (
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-accent">
              {banner.badgeText}
            </p>
          ) : null}

          <h2
            className={cn(
              "font-editorial leading-[1.08] tracking-[-0.015em] text-foreground",
              banner.badgeText && "mt-3",
              single ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"
            )}
          >
            {banner.title}
          </h2>

          {banner.subtitle ? (
            <p className="mt-3.5 text-sm leading-relaxed text-muted-foreground">
              {banner.subtitle}
            </p>
          ) : null}

          {cta ? (
            <div className="mt-7">
              {cta.isExternal ? (
                <a
                  href={cta.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <span>{ctaLabel}</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </a>
              ) : (
                <Link
                  href={cta.href}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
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

/**
 * Editorial 55/45 split spread showcasing active admin promo campaigns,
 * or automatically spotlighting one signature piece from the catalog so the
 * homepage always maintains an editorial rhythm break between product bands.
 */
export async function EditorialSpotlightSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const [promoResult, bestSellersResult, featuredResult, newestResult] =
    await Promise.all([
      getHomepagePromoBanners(),
      getBestSellerHomepageProducts(country),
      getFeaturedHomepageProducts(country),
      getNewestHomepageProducts(country),
    ]);

  const promoBanners = promoResult.isUnavailable
    ? []
    : promoResult.items.slice(0, 2);

  if (promoBanners.length > 0) {
    const isSingle = promoBanners.length === 1;
    return (
      <section
        aria-label="Editorial promotions"
        className="bg-background py-14 lg:py-20"
      >
        <Container>
          {isSingle ? (
            <SplitPromoCard banner={promoBanners[0]} single country={country} />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {promoBanners.map((banner) => (
                <SplitPromoCard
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

  const spotlightProduct = selectEditorialSpotlightProduct(
    bestSellersResult.items,
    featuredResult.items,
    newestResult.items
  );

  if (!spotlightProduct) {
    return null;
  }

  const vm = getProductCardViewModel(spotlightProduct);
  const productHref = localizePath(`/products/${spotlightProduct.slug}`, country);

  return (
    <section
      aria-labelledby="editorial-spotlight-heading"
      className="bg-background py-14 lg:py-20"
    >
      <Container>
        <article className="group mx-auto max-w-5xl overflow-hidden rounded-2xl border border-border/60 bg-surface-subtle/60">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <Link
              href={productHref}
              aria-label={`Discover ${spotlightProduct.name}`}
              className="relative block aspect-square w-full overflow-hidden bg-surface-warm lg:col-span-5"
            >
              {vm.imageUrl ? (
                <Image
                  src={vm.imageUrl}
                  alt={vm.imageAlt}
                  fill
                  loading="lazy"
                  unoptimized={!isNextOptimizedImageUrl(vm.imageUrl)}
                  sizes="(max-width: 1024px) 100vw, 44vw"
                  className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-foreground">
                  <Gem aria-hidden="true" className="size-10 text-accent/70" />
                  <span className="text-xs font-medium">
                    {spotlightProduct.category.name}
                  </span>
                </div>
              )}
            </Link>

            <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-14">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-accent">
                Spotlight
              </p>

              <h2
                id="editorial-spotlight-heading"
                className="font-editorial mt-3 text-3xl leading-[1.08] tracking-[-0.015em] text-foreground sm:text-4xl"
              >
                <Link
                  href={productHref}
                  className="transition-colors hover:text-accent"
                >
                  {spotlightProduct.name}
                </Link>
              </h2>

              <p className="mt-3.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                {spotlightProduct.shortDescription ||
                  "Presented with clear product specifications, respectful cultural notes, and transparent regional pricing."}
              </p>

              <div className="mt-5 flex flex-wrap items-baseline gap-2.5 tabular-nums">
                <span className="text-xl font-semibold text-foreground">
                  {vm.hasPriceRange
                    ? `From ${formatPrice(spotlightProduct.pricing.minPrice, spotlightProduct.pricing.currency)}`
                    : formatPrice(
                        spotlightProduct.pricing.effectivePrice,
                        spotlightProduct.pricing.currency
                      )}
                </span>
                {vm.hasSale && !vm.hasPriceRange ? (
                  <span className="text-sm text-muted-foreground/80 line-through">
                    {formatPrice(
                      spotlightProduct.pricing.price,
                      spotlightProduct.pricing.currency
                    )}
                  </span>
                ) : null}
              </div>

              <div className="mt-7">
                <Link
                  href={productHref}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                >
                  <span>Discover Piece</span>
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </div>
            </div>
          </div>
        </article>
      </Container>
    </section>
  );
}
