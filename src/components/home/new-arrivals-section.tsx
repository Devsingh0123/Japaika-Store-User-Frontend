import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  getFeaturedHomepageProducts,
  getNewestHomepageProducts,
} from "@/lib/api/server-catalog";
import { Container } from "@/components/ui/container";
import { ProductCard } from "@/components/catalog/product-card";
import { MotionReveal } from "@/components/home/motion-reveal";

/**
 * Renders New Arrivals when the catalog contains items distinct from the Featured section.
 * Automatically stays quiet on very small seed catalogs so the homepage never repeats the
 * exact same products back-to-back.
 */
export async function NewArrivalsSection() {
  const [featuredResult, newestResult] = await Promise.all([
    getFeaturedHomepageProducts(),
    getNewestHomepageProducts(),
  ]);

  if (featuredResult.items.length === 0 || newestResult.items.length === 0) {
    return null;
  }

  const featuredIds = new Set(featuredResult.items.map((item) => item.id));
  const distinctNewest = newestResult.items.filter(
    (item) => !featuredIds.has(item.id)
  );

  if (distinctNewest.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="new-arrivals-heading"
      className="border-t border-border bg-background py-14 lg:py-20"
    >
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2
              id="new-arrivals-heading"
              className="font-heading text-3xl font-semibold sm:text-4xl"
            >
              New Arrivals
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              The latest natural stones, bracelets, and sacred items added to
              Japaika.
            </p>
          </div>

          <Link
            href="/products?sort=newest"
            className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary transition-colors hover:text-accent sm:min-h-0 sm:self-auto"
          >
            <span>Shop All New Arrivals</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <MotionReveal className="mt-8 lg:mt-10">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {distinctNewest.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </MotionReveal>
      </Container>
    </section>
  );
}
