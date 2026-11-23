import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { getStorefrontCategories } from "@/lib/api/server-catalog";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { MotionReveal } from "@/components/home/motion-reveal";

const MAX_HOMEPAGE_CATEGORIES = 6;

export async function CategoryShowcase() {
  const { categories } = await getStorefrontCategories();
  const visibleCategories = categories.slice(0, MAX_HOMEPAGE_CATEGORIES);

  return (
    <section aria-labelledby="categories-heading" className="py-14 lg:py-20">
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <h2
              id="categories-heading"
              className="font-heading text-3xl font-semibold sm:text-4xl"
            >
              Shop by Category
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Browse active collections organized by craft, tradition, and
              natural provenance.
            </p>
          </div>

          <Link
            href="/products"
            className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-primary transition-colors hover:text-accent sm:min-h-0 sm:self-auto"
          >
            <span>View Full Catalog</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <MotionReveal className="mt-8 lg:mt-10">
          {visibleCategories.length === 0 ? (
            <EmptyState
              icon={<Compass className="size-6" />}
              title="Collections are being curated"
              description="Active storefront categories from our catalog will appear here automatically as they are published."
              action={
                <Link
                  href="/products"
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Browse All Products
                </Link>
              }
            />
          ) : visibleCategories.length === 1 ? (
            /* Editorial horizontal spotlight when 1 active category is live */
            <article className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <Link
                  href={`/categories/${visibleCategories[0].slug}`}
                  aria-label={`Explore ${visibleCategories[0].name}`}
                  className="group relative block aspect-[16/10] w-full overflow-hidden bg-surface-subtle lg:col-span-6 lg:aspect-auto lg:min-h-80"
                >
                  {visibleCategories[0].imageUrl ? (
                    <Image
                      src={visibleCategories[0].imageUrl}
                      alt={visibleCategories[0].name}
                      fill
                      loading="lazy"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full min-h-56 w-full items-center justify-center p-10">
                      <Image
                        src={siteConfig.brandAssets.emblem}
                        alt=""
                        aria-hidden="true"
                        width={136}
                        height={136}
                        className="size-28 object-contain opacity-90 sm:size-32"
                      />
                    </div>
                  )}
                </Link>

                <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-6 lg:p-10">
                  <p className="text-xs font-medium text-accent tabular-nums">
                    {visibleCategories[0].productCount}{" "}
                    {visibleCategories[0].productCount === 1
                      ? "item available"
                      : "items available"}
                  </p>
                  <h3 className="mt-2 font-heading text-3xl font-semibold text-foreground sm:text-4xl">
                    <Link
                      href={`/categories/${visibleCategories[0].slug}`}
                      className="transition-colors hover:text-accent"
                    >
                      {visibleCategories[0].name}
                    </Link>
                  </h3>
                  {visibleCategories[0].description ? (
                    <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                      {visibleCategories[0].description}
                    </p>
                  ) : null}

                  {visibleCategories[0].subcategories.length > 0 ? (
                    <div className="mt-5 flex flex-wrap gap-2">
                      {visibleCategories[0].subcategories.map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/categories/${sub.slug}`}
                          className="inline-flex min-h-9 items-center rounded-full border border-border bg-surface-subtle px-3.5 text-xs font-medium text-foreground transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent-soft-foreground"
                        >
                          {sub.name}
                        </Link>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-6">
                    <Link
                      href={`/categories/${visibleCategories[0].slug}`}
                      className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      <span>Explore {visibleCategories[0].name}</span>
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ) : (
            /* Adaptive 2-to-3 column gallery grid when multiple categories exist */
            <div
              className={cn(
                "grid grid-cols-1 gap-5 sm:grid-cols-2",
                visibleCategories.length >= 3 && "lg:grid-cols-3"
              )}
            >
              {visibleCategories.map((category) => (
                <article
                  key={category.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors duration-200 hover:border-foreground/20"
                >
                  <Link
                    href={`/categories/${category.slug}`}
                    aria-label={`Explore ${category.name}`}
                    className="relative block aspect-[16/10] w-full overflow-hidden bg-surface-subtle"
                  >
                    {category.imageUrl ? (
                      <Image
                        src={category.imageUrl}
                        alt={category.name}
                        fill
                        loading="lazy"
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center p-8">
                        <Image
                          src={siteConfig.brandAssets.emblem}
                          alt=""
                          aria-hidden="true"
                          width={96}
                          height={96}
                          className="size-24 object-contain opacity-85"
                        />
                      </div>
                    )}
                  </Link>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-heading text-2xl font-semibold text-foreground">
                        <Link
                          href={`/categories/${category.slug}`}
                          className="transition-colors hover:text-accent"
                        >
                          {category.name}
                        </Link>
                      </h3>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {category.productCount}{" "}
                        {category.productCount === 1 ? "item" : "items"}
                      </span>
                    </div>

                    {category.description ? (
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {category.description}
                      </p>
                    ) : null}

                    {category.subcategories.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {category.subcategories.slice(0, 4).map((sub) => (
                          <Link
                            key={sub.id}
                            href={`/categories/${sub.slug}`}
                            className="rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    ) : null}

                    <div className="mt-auto pt-4">
                      <Link
                        href={`/categories/${category.slug}`}
                        className="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-primary transition-colors hover:text-accent sm:min-h-0"
                      >
                        <span>Shop {category.name}</span>
                        <ArrowRight aria-hidden="true" className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </MotionReveal>
      </Container>
    </section>
  );
}

export function CategoryShowcaseSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading categories"
      className="py-14 lg:py-20"
    >
      <Container>
        <div className="space-y-2">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <Skeleton className="aspect-[16/10] w-full rounded-none" />
              <div className="space-y-2.5 p-5">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-4 w-full" />
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
