import Link from "next/link";
import { resolveCategoryBannerImages } from "@/lib/catalog-query";
import { localizePath, type MarketCountry } from "@/lib/market";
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
  const pieceLabel = `${category.productCount} ${
    category.productCount === 1 ? "piece" : "pieces"
  }`;

  return (
    <>
      {/* Clean Top Breadcrumb Bar */}
      <div className="border-b border-border/70 bg-surface-subtle/40">
        <Container className="py-2.5 sm:py-3">
          <Breadcrumbs items={breadcrumbItems} />
        </Container>
      </div>

      {bannerImages.hasImage && bannerImages.primaryImageUrl ? (
        <section
          aria-label={category.name}
          className="relative flex aspect-square w-full flex-col justify-end overflow-hidden border-b border-border/75 bg-primary sm:max-h-[520px] md:aspect-[8/3] md:max-h-[560px] md:justify-center"
        >
          <ResponsiveBannerImage
            imageUrl={bannerImages.primaryImageUrl}
            mobileImageUrl={bannerImages.mobileImageUrl}
            alt={category.name}
            sizes="100vw"
            desktopWidth={1600}
            desktopHeight={600}
            mobileWidth={800}
            mobileHeight={800}
            isLcp
          />

          {/* Directional Neelam Ink Scrim for High-Contrast Editorial Readability */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/90 via-primary/50 via-55% to-primary/15 md:bg-gradient-to-r md:from-primary/88 md:via-primary/52 md:to-primary/10"
          />

          <Container className="relative z-10 py-7 sm:py-9 md:py-10">
            <div className="max-w-2xl space-y-3.5">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-editorial text-3xl leading-[1.06] tracking-[-0.015em] text-white sm:text-4xl lg:text-5xl">
                  {category.name}
                </h1>
                <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white/95 tabular-nums backdrop-blur-xs">
                  {pieceLabel}
                </span>
              </div>

              {category.description ? (
                <p className="max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                  {category.description}
                </p>
              ) : null}

              {category.subcategories.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {category.subcategories.map((sub) => (
                    <Link
                      key={sub.id}
                      href={localizePath(`/categories/${sub.slug}`, country)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-white/25 bg-primary/45 px-3.5 text-xs font-medium text-white backdrop-blur-sm transition-colors hover:border-white hover:bg-white hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                    >
                      <span>{sub.name}</span>
                      <span className="opacity-75 tabular-nums">
                        ({sub.productCount})
                      </span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          </Container>
        </section>
      ) : (
        <section
          aria-label={category.name}
          className="border-b border-border bg-surface-subtle/55"
        >
          <Container className="py-8 sm:py-10 lg:py-12">
            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <h1 className="font-editorial text-3xl leading-[1.08] text-foreground sm:text-4xl lg:text-[2.75rem]">
                  {category.name}
                </h1>
                <span className="text-xs font-medium text-muted-foreground tabular-nums sm:text-sm">
                  ({pieceLabel})
                </span>
              </div>

              {category.description ? (
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {category.description}
                </p>
              ) : null}

              {category.subcategories.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {category.subcategories.map((sub) => (
                    <Link
                      key={sub.id}
                      href={localizePath(`/categories/${sub.slug}`, country)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent-soft-foreground"
                    >
                      <span>{sub.name}</span>
                      <span className="text-muted-foreground tabular-nums">
                        ({sub.productCount})
                      </span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
