import Image from "next/image";
import Link from "next/link";
import { ArrowRight, FileCheck2, Gem } from "lucide-react";
import {
  getFeaturedHomepageProducts,
  getHomepageHeroBanners,
  getNewestHomepageProducts,
  getStorefrontCategories,
} from "@/lib/api/server-catalog";
import { formatPrice } from "@/lib/format";
import {
  buildMarqueeItems,
  getProductCardViewModel,
  isNextOptimizedImageUrl,
  selectHomepageProductSets,
} from "@/lib/homepage";
import {
  DEFAULT_COUNTRY,
  getMarketPricingCopy,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { siteConfig } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { HeroBannerCarousel } from "@/components/home/hero-banner-carousel";
import { CollectionMarquee } from "@/components/home/collection-marquee";

export async function HeroSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const [heroBannersResult, featuredResult, newestResult, categoriesResult] =
    await Promise.all([
      getHomepageHeroBanners(),
      getFeaturedHomepageProducts(country),
      getNewestHomepageProducts(country),
      getStorefrontCategories(country),
    ]);

  const heroBanners = heroBannersResult.items;
  const { spotlightProduct } = selectHomepageProductSets(
    featuredResult.items,
    newestResult.items
  );
  const primaryCategory = categoriesResult.categories[0] ?? null;
  const marqueeItems = buildMarqueeItems(
    categoriesResult.categories.map((category) => category.name),
    country
  );
  const pricingCopy = getMarketPricingCopy(country);

  const spotlightViewModel = spotlightProduct
    ? getProductCardViewModel(spotlightProduct)
    : null;

  return (
    <div className="bg-background">
      {heroBanners.length > 0 ? (
        <HeroBannerCarousel banners={heroBanners} country={country} />
      ) : (
        <section
          aria-labelledby="hero-heading"
          className="relative overflow-hidden bg-background"
        >
          {/* Architectural Warm Backdrop Plane */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-[46%] bg-surface-warm/70 lg:block"
          />

          <Container className="relative py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Left Editorial Typography */}
              <div className="space-y-6 lg:col-span-7 lg:pr-8">
                {primaryCategory ? (
                  <div>
                    <Link
                      href={localizePath(`/categories/${primaryCategory.slug}`, country)}
                      className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground"
                    >
                      <Gem
                        aria-hidden="true"
                        className="size-3.5 text-accent"
                      />
                      <span>Curating {primaryCategory.name}</span>
                    </Link>
                  </div>
                ) : null}

                <h1
                  id="hero-heading"
                  className="font-editorial max-w-2xl text-4xl leading-[1.05] text-foreground sm:text-5xl lg:text-[4rem]"
                >
                  Thoughtfully curated gemstones, Rudraksha, and sacred craft.
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Explore gemstones, Rudraksha, bracelets, Yantras, and
                  traditional spiritual essentials presented with clear product
                  details, {pricingCopy.standardManifestoPhrase}, and ethical
                  guidance.
                </p>

                <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                  <Link
                    href={localizePath("/products", country)}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-7 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
                  >
                    <span>Explore Collection</span>
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                  <Link
                    href="#japaika-standard"
                    className="inline-flex h-12 items-center justify-center rounded-lg border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
                  >
                    Our Standards
                  </Link>
                </div>
              </div>

              {/* Right Sculptural Museum Plinth Showcase */}
              <div className="lg:col-span-5">
                {spotlightProduct && spotlightViewModel ? (
                  <div className="group relative overflow-hidden rounded-2xl border border-border/90 bg-card shadow-[0_24px_60px_-32px_rgba(26,35,50,0.18)]">
                    <Link
                      href={localizePath(`/products/${spotlightProduct.slug}`, country)}
                      aria-label={`View featured piece: ${spotlightProduct.name}`}
                      className="relative block aspect-[4/3.8] w-full overflow-hidden bg-surface-warm/60 p-6 sm:p-8"
                    >
                      {spotlightViewModel.imageUrl ? (
                        <div className="relative h-full w-full">
                          <Image
                            src={spotlightViewModel.imageUrl}
                            alt={spotlightViewModel.imageAlt}
                            fill
                            preload
                            unoptimized={
                              !isNextOptimizedImageUrl(
                                spotlightViewModel.imageUrl
                              )
                            }
                            sizes="(max-width: 1024px) 100vw, 42vw"
                            className="object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                          />
                        </div>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center p-10">
                          <Image
                            src={siteConfig.brandAssets.emblem}
                            alt=""
                            aria-hidden="true"
                            width={160}
                            height={160}
                            preload
                            className="size-36 object-contain"
                          />
                        </div>
                      )}

                      {spotlightViewModel.showCertificateBadge ? (
                        <div className="pointer-events-none absolute right-4 top-4">
                          <Badge
                            variant="outline"
                            className="border-border/80 bg-card/92 text-primary backdrop-blur-xs"
                          >
                            <FileCheck2
                              aria-hidden="true"
                              className="text-accent"
                            />
                            With Certificate
                          </Badge>
                        </div>
                      ) : null}
                    </Link>

                    <div className="flex flex-col gap-3 border-t border-border/70 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
                      <div className="min-w-0 space-y-1">
                        <p className="text-xs font-medium text-muted-foreground">
                          {spotlightProduct.category.name}
                        </p>
                        <h2 className="truncate font-sans text-lg font-semibold leading-snug text-foreground sm:text-xl">
                          <Link
                            href={localizePath(`/products/${spotlightProduct.slug}`, country)}
                            className="transition-colors hover:text-accent"
                          >
                            {spotlightProduct.name}
                          </Link>
                        </h2>
                        <div className="flex items-baseline gap-2 pt-0.5 tabular-nums">
                          <span className="text-lg font-semibold text-foreground">
                            {formatPrice(
                              spotlightProduct.pricing.effectivePrice,
                              spotlightProduct.pricing.currency
                            )}
                          </span>
                          {spotlightViewModel.hasSale ? (
                            <>
                              <span className="text-xs text-muted-foreground line-through">
                                {formatPrice(
                                  spotlightProduct.pricing.price,
                                  spotlightProduct.pricing.currency
                                )}
                              </span>
                              <span className="text-xs font-semibold text-accent">
                                -{spotlightProduct.pricing.discountPercent}%
                              </span>
                            </>
                          ) : null}
                        </div>
                      </div>

                      <Link
                        href={localizePath(`/products/${spotlightProduct.slug}`, country)}
                        className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-4 text-xs font-semibold text-primary transition-colors hover:border-foreground/25 hover:bg-secondary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
                      >
                        <span>View Piece</span>
                        <ArrowRight aria-hidden="true" className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  /* Serene Neelam-Ink Atelier Crest Plinth when catalog has 0 published products */
                  <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-primary px-8 py-14 text-center text-primary-foreground shadow-[0_24px_60px_-32px_rgba(26,35,50,0.35)] sm:py-16">
                    <Image
                      src={siteConfig.brandAssets.emblem}
                      alt=""
                      aria-hidden="true"
                      width={148}
                      height={148}
                      preload
                      className="size-32 object-contain sm:size-36"
                    />
                    <div className="mt-5 inline-flex items-center rounded-full bg-background/95 px-5 py-2 shadow-xs">
                      <Image
                        src={siteConfig.brandAssets.wordmark}
                        alt=""
                        aria-hidden="true"
                        width={115}
                        height={36}
                        preload
                        className="h-8 w-[104px] object-contain"
                      />
                    </div>
                    <p className="mt-4 max-w-xs text-sm leading-relaxed text-primary-foreground/80">
                      Curated gemstones, Rudraksha, and traditional spiritual
                      essentials presented with clarity and care.
                    </p>
                    {primaryCategory ? (
                      <Link
                        href={localizePath(
                          `/categories/${primaryCategory.slug}`,
                          country
                        )}
                        className="mt-6 inline-flex h-11 items-center gap-1.5 rounded-lg bg-gold px-5 text-xs font-semibold text-primary transition-colors hover:bg-gold-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/50"
                      >
                        <span>Browse {primaryCategory.name}</span>
                        <ArrowRight aria-hidden="true" className="size-3.5" />
                      </Link>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </Container>
        </section>
      )}

      {/* Full-Width Seamless Collection & Brand Marquee */}
      <CollectionMarquee items={marqueeItems} />
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading storefront hero">
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <Container className="flex min-h-[500px] flex-col justify-end pt-12 pb-14 sm:min-h-[540px] sm:pt-16 sm:pb-16 lg:min-h-[600px] lg:justify-center lg:py-20">
          <div className="max-w-2xl space-y-5">
            <Skeleton className="h-7 w-40 rounded-full bg-primary-foreground/15" />
            <div className="space-y-3">
              <Skeleton className="h-11 w-full max-w-xl bg-primary-foreground/15 sm:h-14" />
              <Skeleton className="h-11 w-4/5 max-w-md bg-primary-foreground/15 sm:h-14" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-full max-w-lg bg-primary-foreground/12" />
              <Skeleton className="h-4 w-3/4 max-w-md bg-primary-foreground/12" />
            </div>
            <div className="pt-1">
              <Skeleton className="h-12 w-44 rounded-lg bg-gold/40" />
            </div>
          </div>
        </Container>
      </section>

      {/* Collection Marquee Strip Placeholder */}
      <div className="h-12 w-full border-t border-white/10 bg-primary" />
    </div>
  );
}
