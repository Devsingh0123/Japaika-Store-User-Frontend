import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getBestSellerHomepageProducts } from "@/lib/api/server-catalog";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { Container } from "@/components/ui/container";
import { ProductCard } from "@/components/catalog/product-card";

/**
 * Displays admin-curated Best Sellers right below the hero marquee in a clean,
 * editorial 4-column grid matching Featured Collection.
 */
export async function BestSellersSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const { items, isUnavailable } = await getBestSellerHomepageProducts(country);

  if (isUnavailable || items.length === 0) {
    return null;
  }

  return (
    <section
      id="best-sellers"
      aria-labelledby="best-sellers-heading"
      className="scroll-mt-20 bg-background py-14 lg:py-20"
    >
      <Container>
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="best-sellers-heading"
            className="font-editorial text-[2rem] leading-[1.08] tracking-[-0.015em] text-foreground sm:text-[2.4rem]"
          >
            Best Sellers
          </h2>

          <Link
            href={localizePath(
              "/products?bestSeller=true&sort=best_seller",
              country
            )}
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
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
