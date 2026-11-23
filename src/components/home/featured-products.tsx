import Link from "next/link";
import { ArrowRight, Gem } from "lucide-react";
import {
  getFeaturedHomepageProducts,
  getNewestHomepageProducts,
} from "@/lib/api/server-catalog";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/catalog/product-card";
import { MotionReveal } from "@/components/home/motion-reveal";

export async function FeaturedProductsSection() {
  const featuredResult = await getFeaturedHomepageProducts();
  const usingFallback = featuredResult.items.length === 0;
  const fallbackResult = usingFallback
    ? await getNewestHomepageProducts()
    : null;

  const products = usingFallback
    ? (fallbackResult?.items ?? [])
    : featuredResult.items;
  const heading = usingFallback ? "Curated Collection" : "Featured Collection";
  const subtitle = usingFallback
    ? "Recently published gemstones, Rudraksha, and sacred craft available now."
    : "Hand-selected natural stones and sacred pieces highlighted by our atelier.";

  return (
    <section
      aria-labelledby="featured-products-heading"
      className="border-t border-border bg-surface-subtle/55 py-14 lg:py-20"
    >
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2
              id="featured-products-heading"
              className="font-heading text-3xl font-semibold sm:text-4xl"
            >
              {heading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              {subtitle}
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary transition-colors hover:text-accent sm:min-h-0 sm:self-auto"
          >
            <span>Explore All Products</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <MotionReveal className="mt-8 lg:mt-10">
          {products.length === 0 ? (
            <EmptyState
              icon={<Gem className="size-6" />}
              title="New pieces arriving shortly"
              description="Published gemstones, Rudraksha, and ritual essentials will appear here automatically as soon as they go live in the catalog."
              action={
                <Link
                  href="/authenticity"
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary"
                >
                  Read Our Authenticity Promise
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </MotionReveal>
      </Container>
    </section>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <section
      aria-busy="true"
      aria-label="Loading products"
      className="border-t border-border bg-surface-subtle/55 py-14 lg:py-20"
    >
      <Container>
        <div className="space-y-2">
          <Skeleton className="h-9 w-60" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: count }).map((_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </Container>
    </section>
  );
}
