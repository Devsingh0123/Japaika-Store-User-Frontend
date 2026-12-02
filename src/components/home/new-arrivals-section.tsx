import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  getBestSellerHomepageProducts,
  getFeaturedHomepageProducts,
  getNewestHomepageProducts,
} from "@/lib/api/server-catalog";
import { selectNewArrivalsForHomepage } from "@/lib/homepage";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { Container } from "@/components/ui/container";
import { ProductShelf } from "@/components/home/product-shelf";

/**
 * Separate, visible New Arrivals rail placed after The Japaika Standard.
 * Prioritizes newly published pieces not already showcased above, and still
 * surfaces recent arrivals cleanly for compact catalogs.
 */
export async function NewArrivalsSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const [bestSellersResult, featuredResult, newestResult] = await Promise.all([
    getBestSellerHomepageProducts(country),
    getFeaturedHomepageProducts(country),
    getNewestHomepageProducts(country),
  ]);

  const newArrivals = selectNewArrivalsForHomepage(
    newestResult.items,
    featuredResult.items,
    bestSellersResult.items,
    10
  );

  if (newArrivals.length === 0) {
    return null;
  }

  return (
    <section
      id="new-arrivals"
      aria-labelledby="new-arrivals-heading"
      className="scroll-mt-20 bg-background py-14 lg:py-20"
    >
      <Container>
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="new-arrivals-heading"
            className="font-editorial text-[2rem] leading-[1.08] tracking-[-0.015em] text-foreground sm:text-[2.4rem]"
          >
            New Arrivals
          </h2>

          <Link
            href={localizePath("/products?sort=newest", country)}
            className="group inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>View all</span>
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        <div className="mt-7 lg:mt-9">
          <ProductShelf products={newArrivals} label="New arrivals" />
        </div>
      </Container>
    </section>
  );
}
