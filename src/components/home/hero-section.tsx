import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ShieldCheck, Truck } from "lucide-react";
import {
  getFeaturedHomepageProducts,
  getNewestHomepageProducts,
  getStorefrontCategories,
} from "@/lib/api/server-catalog";
import { formatInr } from "@/lib/format";
import { siteConfig } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export async function HeroSection() {
  const [featuredResult, newestResult, categoriesResult] = await Promise.all([
    getFeaturedHomepageProducts(),
    getNewestHomepageProducts(),
    getStorefrontCategories(),
  ]);

  const spotlightProduct =
    featuredResult.items[0] ?? newestResult.items[0] ?? null;
  const primaryCategory = categoriesResult.categories[0] ?? null;

  const spotlightImage =
    spotlightProduct?.primaryMedia?.mediaType === "video"
      ? spotlightProduct.primaryMedia.thumbnailUrl
      : spotlightProduct?.primaryMedia?.mediaUrl;

  const spotlightHasSale =
    spotlightProduct !== null &&
    spotlightProduct.pricing.salePrice !== null &&
    Number(spotlightProduct.pricing.salePrice) <
      Number(spotlightProduct.pricing.price) &&
    spotlightProduct.pricing.discountPercent > 0;

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-border bg-background"
    >
      {/* Subtle architectural corner warmth — clean and restrained */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 bg-surface-subtle/70 lg:block"
      />

      <Container className="relative py-10 sm:py-14 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <div className="space-y-6 lg:col-span-7 lg:pr-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="accent" className="px-3 py-1 text-xs">
                <ShieldCheck aria-hidden="true" />
                Lab-Certified Authenticity
              </Badge>
              {primaryCategory ? (
                <Link
                  href={`/categories/${primaryCategory.slug}`}
                  className="inline-flex items-center rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground"
                >
                  Now featuring {primaryCategory.name}
                </Link>
              ) : null}
            </div>

            <h1
              id="hero-heading"
              className="max-w-2xl font-heading text-4xl font-semibold leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-[3.65rem]"
            >
              Natural gemstones and sacred craft, verified to the last ratti.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Authentic gemstones, Rudraksha, Yantras, and ritual essentials
              sourced with transparent origin details, independent lab
              certification, and honest wearing guidance.
            </p>

            {/* Primary & Secondary CTAs (48px touch-friendly height) */}
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <Link
                href="/products"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-7 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
              >
                <span>Explore Collection</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
              <Link
                href="/authenticity"
                className="inline-flex h-12 items-center justify-center rounded-lg border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
              >
                Certification Standards
              </Link>
            </div>

            {/* Quiet Factual Trust Assurances */}
            <div className="grid grid-cols-1 gap-3 border-t border-border pt-6 sm:grid-cols-3 sm:gap-4">
              <div className="flex items-center gap-2.5 text-xs font-medium text-foreground/90">
                <CheckCircle2
                  aria-hidden="true"
                  className="size-4 shrink-0 text-success"
                />
                <span>Independent Lab Reports</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-medium text-foreground/90">
                <ShieldCheck
                  aria-hidden="true"
                  className="size-4 shrink-0 text-accent"
                />
                <span>GST-Inclusive Pricing</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-medium text-foreground/90">
                <Truck
                  aria-hidden="true"
                  className="size-4 shrink-0 text-primary"
                />
                <span>Insured Delivery Across India</span>
              </div>
            </div>
          </div>

          {/* Right Curated Showcase Column (rendered immediately without opacity-0 delay for optimal LCP) */}
          <div className="lg:col-span-5">
            {spotlightProduct ? (
              <div className="relative overflow-hidden rounded-2xl border border-border bg-card">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-surface-subtle/60 px-4 py-3 sm:px-5">
                  <Badge variant="default">Curated Piece</Badge>
                  {spotlightProduct.hasCertificate ? (
                    <Badge variant="success">
                      <ShieldCheck aria-hidden="true" />
                      Lab Certified
                    </Badge>
                  ) : null}
                </div>

                <Link
                  href={`/products/${spotlightProduct.slug}`}
                  aria-label={`View featured piece: ${spotlightProduct.name}`}
                  className="group relative block aspect-[4/3.6] w-full overflow-hidden bg-white p-4 sm:p-6"
                >
                  {spotlightImage ? (
                    <div className="relative h-full w-full">
                      <Image
                        src={spotlightImage}
                        alt={
                          spotlightProduct.primaryMedia?.altText?.trim() ||
                          spotlightProduct.name
                        }
                        fill
                        preload
                        loading="eager"
                        fetchPriority="high"
                        sizes="(max-width: 1024px) 100vw, 42vw"
                        className="object-contain transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </div>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-10">
                      <Image
                        src={siteConfig.brandAssets.emblem}
                        alt=""
                        aria-hidden="true"
                        width={160}
                        height={160}
                        preload
                        loading="eager"
                        className="size-36 object-contain"
                      />
                    </div>
                  )}
                </Link>

                <div className="flex flex-col gap-3 border-t border-border/70 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      {spotlightProduct.category.name}
                    </p>
                    <h2 className="truncate font-heading text-2xl font-semibold text-foreground">
                      <Link
                        href={`/products/${spotlightProduct.slug}`}
                        className="transition-colors hover:text-accent"
                      >
                        {spotlightProduct.name}
                      </Link>
                    </h2>
                    <div className="flex items-baseline gap-2 pt-0.5 tabular-nums">
                      <span className="text-lg font-semibold text-foreground">
                        {formatInr(spotlightProduct.pricing.effectivePrice)}
                      </span>
                      {spotlightHasSale ? (
                        <>
                          <span className="text-xs text-muted-foreground line-through">
                            {formatInr(spotlightProduct.pricing.price)}
                          </span>
                          <span className="text-xs font-semibold text-accent">
                            {spotlightProduct.pricing.discountPercent}% off
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <Link
                    href={`/products/${spotlightProduct.slug}`}
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-4 text-xs font-semibold text-primary transition-colors hover:border-foreground/25 hover:bg-secondary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
                  >
                    <span>View Piece</span>
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              /* Graceful Brand Atelier Card when catalog has 0 published products yet */
              <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-border bg-card px-8 py-14 text-center sm:py-16">
                <Image
                  src={siteConfig.brandAssets.emblem}
                  alt=""
                  aria-hidden="true"
                  width={152}
                  height={152}
                  priority
                  className="size-32 object-contain sm:size-36"
                />
                <Image
                  src={siteConfig.brandAssets.wordmark}
                  alt=""
                  aria-hidden="true"
                  width={115}
                  height={36}
                  priority
                  className="mt-5 h-9 w-[115px] object-contain"
                />
                <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  Every gemstone and sacred artifact in our atelier is inspected
                  for natural authenticity before dispatch.
                </p>
                {primaryCategory ? (
                  <Link
                    href={`/categories/${primaryCategory.slug}`}
                    className="mt-6 inline-flex h-11 items-center gap-1.5 rounded-lg bg-accent px-5 text-xs font-semibold text-accent-foreground transition-colors hover:bg-accent/90"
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
  );
}

export function HeroSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading storefront hero"
      className="border-b border-border bg-background"
    >
      <Container className="py-10 sm:py-14 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-7">
            <Skeleton className="h-6 w-48 rounded-full" />
            <div className="space-y-3">
              <Skeleton className="h-12 w-full max-w-xl" />
              <Skeleton className="h-12 w-4/5 max-w-md" />
            </div>
            <Skeleton className="h-16 w-full max-w-lg" />
            <div className="flex gap-3">
              <Skeleton className="h-12 w-44 rounded-lg" />
              <Skeleton className="h-12 w-44 rounded-lg" />
            </div>
          </div>
          <div className="lg:col-span-5">
            <Skeleton className="aspect-[4/4.3] w-full rounded-2xl" />
          </div>
        </div>
      </Container>
    </section>
  );
}
