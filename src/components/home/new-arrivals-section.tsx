import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  getFeaturedHomepageProducts,
  getNewestHomepageProducts,
} from "@/lib/api/server-catalog";
import { selectHomepageProductSets } from "@/lib/homepage";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { Container } from "@/components/ui/container";
import { ProductCollectionLayout } from "@/components/home/product-collection-layout";

/**
 * Renders New Arrivals strictly deduplicated against Featured items.
 * Automatically stays quiet when no distinct new arrivals exist so small catalogs
 * never display duplicate product rows back-to-back.
 */
export async function NewArrivalsSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const [featuredResult, newestResult] = await Promise.all([
    getFeaturedHomepageProducts(country),
    getNewestHomepageProducts(country),
  ]);

  const { newArrivals } = selectHomepageProductSets(
    featuredResult.items,
    newestResult.items
  );

  if (newArrivals.length === 0) {
    return null;
  }

  return (
    <section
      id="new-arrivals"
      aria-labelledby="new-arrivals-heading"
      className="scroll-mt-20 border-t border-border bg-background py-14 lg:py-20"
    >
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2
              id="new-arrivals-heading"
              className="font-editorial text-3xl leading-[1.08] text-foreground sm:text-4xl lg:text-[2.65rem]"
            >
              New Arrivals
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              The latest gemstones, Rudraksha, bracelets, and sacred pieces
              added to Japaika.
            </p>
          </div>

          <Link
            href={localizePath("/products?sort=newest", country)}
            className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary transition-colors hover:text-accent sm:min-h-0 sm:self-auto"
          >
            <span>Shop All New Arrivals</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="mt-8 lg:mt-10">
          <ProductCollectionLayout
            products={newArrivals}
            variant="shelf"
            shelfLabel="New arrivals"
          />
        </div>
      </Container>
    </section>
  );
}
