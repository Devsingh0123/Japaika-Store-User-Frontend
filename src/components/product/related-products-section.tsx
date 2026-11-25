import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getStorefrontProducts } from "@/lib/api/server-catalog";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { selectRelatedProducts } from "@/lib/product-detail";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/catalog/product-card";

export interface RelatedProductsSectionProps {
  currentProductId: string;
  categorySlug: string;
  categoryName: string;
  country?: MarketCountry;
}

export async function RelatedProductsSection({
  currentProductId,
  categorySlug,
  categoryName,
  country = DEFAULT_COUNTRY,
}: RelatedProductsSectionProps) {
  const categoryResult = await getStorefrontProducts({
    country,
    category: categorySlug,
    limit: 5,
  });

  const sameCategoryCount = categoryResult.items.filter(
    (item) => item.id !== currentProductId
  ).length;

  const fallbackResult =
    sameCategoryCount < 4
      ? await getStorefrontProducts({ country, sort: "featured", limit: 5 })
      : null;

  const { items, isSameCategoryOnly } = selectRelatedProducts(
    currentProductId,
    categoryResult.items,
    fallbackResult?.items ?? [],
    4
  );

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="related-pieces-heading"
      className="border-t border-border/75 py-12 lg:py-16"
    >
      <Container>
        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="related-pieces-heading"
              className="font-heading text-2xl font-normal tracking-tight text-foreground sm:text-3xl"
            >
              {isSameCategoryOnly
                ? `More in ${categoryName}`
                : "Explore More Pieces"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {isSameCategoryOnly
                ? `Curated selections from our ${categoryName} collection.`
                : "Additional gemstones, Rudraksha, and bracelets from the catalog."}
            </p>
          </div>

          <Link
            href={localizePath(
              isSameCategoryOnly ? `/categories/${categorySlug}` : "/products",
              country
            )}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 transition-colors hover:text-accent hover:underline sm:min-h-0"
          >
            <span>
              {isSameCategoryOnly ? `All ${categoryName}` : "View Full Catalog"}
            </span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </Container>
    </section>
  );
}

export function RelatedProductsSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading related products"
      className="border-t border-border/75 py-12 lg:py-16"
    >
      <Container>
        <div className="mb-7 space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </Container>
    </section>
  );
}
