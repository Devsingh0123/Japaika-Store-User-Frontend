import Image from "next/image";
import Link from "next/link";
import { Compass, Gem, Search, X } from "lucide-react";
import {
  getStorefrontCategories,
  getStorefrontProducts,
} from "@/lib/api/server-catalog";
import {
  buildCatalogHref,
  CATALOG_PAGE_SIZE,
  countActiveFilters,
  getActiveFilterChips,
  parseCatalogSearchParams,
  toProductsApiParams,
  type RawSearchParams,
} from "@/lib/catalog-query";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import {
  DEFAULT_COUNTRY,
  getMarketPricingCopy,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import type { CategoryDetail } from "@/types/catalog";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/catalog/product-card";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/catalog/breadcrumbs";
import { CatalogFiltersSidebar } from "@/components/catalog/catalog-filters";
import { CatalogToolbar } from "@/components/catalog/catalog-toolbar";
import { CatalogPagination } from "@/components/catalog/catalog-pagination";

export interface CatalogListingProps {
  mode: "shop" | "category" | "search";
  basePath: string;
  country?: MarketCountry;
  rawSearchParams: RawSearchParams;
  category?: CategoryDetail;
}

export async function CatalogListing({
  mode,
  basePath,
  country = DEFAULT_COUNTRY,
  rawSearchParams,
  category,
}: CatalogListingProps) {
  const lockedCategorySlug = category?.slug;
  const state = parseCatalogSearchParams(rawSearchParams, {
    lockedCategorySlug,
  });

  const [categoriesResult, productsResult] = await Promise.all([
    getStorefrontCategories(country),
    getStorefrontProducts(
      toProductsApiParams(state, CATALOG_PAGE_SIZE, country)
    ),
  ]);

  const categories = categoriesResult.categories;
  const pricingCopy = getMarketPricingCopy(country);
  const excludeSearchFromCount = mode === "search";
  const activeFilterCount = countActiveFilters(state, {
    lockedCategorySlug,
    excludeSearch: excludeSearchFromCount,
  });
  const activeChips = getActiveFilterChips(state, categories, {
    basePath,
    lockedCategorySlug,
    excludeSearch: excludeSearchFromCount,
    country,
  });

  const clearAllHref =
    mode === "search" && state.q
      ? buildCatalogHref(basePath, { page: 1, q: state.q, sort: state.sort })
      : basePath;

  const homeHref = localizePath("/", country);
  const shopHref = localizePath("/products", country);
  const searchHref = localizePath("/search", country);

  const breadcrumbItems: BreadcrumbItem[] =
    mode === "category" && category
      ? [
          { label: "Home", href: homeHref },
          { label: "Shop", href: shopHref },
          ...(category.parent
            ? [
                {
                  label: category.parent.name,
                  href: localizePath(`/categories/${category.parent.slug}`, country),
                },
              ]
            : []),
          { label: category.name },
        ]
      : mode === "search"
        ? [{ label: "Home", href: homeHref }, { label: "Search" }]
        : [{ label: "Home", href: homeHref }, { label: "Shop All" }];

  return (
    <div className="bg-background">
      {/* Editorial Catalog Header */}
      <section className="border-b border-border bg-surface-subtle/55">
        <Container className="py-8 sm:py-10 lg:py-12">
          <Breadcrumbs items={breadcrumbItems} className="mb-4" />

          {mode === "category" && category ? (
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div
                className={
                  category.imageUrl ? "space-y-4 lg:col-span-8" : "space-y-4 lg:col-span-10"
                }
              >
                <div className="flex flex-wrap items-baseline gap-3">
                  <h1 className="font-heading text-3xl font-normal tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem]">
                    {category.name}
                  </h1>
                  <span className="text-xs font-medium text-muted-foreground tabular-nums sm:text-sm">
                    ({category.productCount}{" "}
                    {category.productCount === 1 ? "piece" : "pieces"})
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

              {category.imageUrl ? (
                <div className="hidden lg:col-span-4 lg:block">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
                    <Image
                      src={category.imageUrl}
                      alt={category.name}
                      fill
                      preload
                      unoptimized={!isNextOptimizedImageUrl(category.imageUrl)}
                      sizes="360px"
                      className="object-cover"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          ) : mode === "search" ? (
            <div className="max-w-3xl space-y-5">
              <div className="space-y-2">
                <h1 className="font-heading text-3xl font-normal tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem]">
                  {state.q
                    ? `Search results for "${state.q}"`
                    : "Search Collection"}
                </h1>
                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {state.q
                    ? `${productsResult.pagination.totalItems} ${
                        productsResult.pagination.totalItems === 1
                          ? "piece found"
                          : "pieces found"
                      } across active Japaika collections.`
                    : "Search by gemstone, Rudraksha, bracelet, category name, or product SKU."}
                </p>
              </div>

              <form
                method="get"
                action={searchHref}
                role="search"
                className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
              >
                <label htmlFor="search-page-input" className="sr-only">
                  Search Japaika catalog
                </label>
                <div className="relative flex-1">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <Input
                    key={state.q ?? ""}
                    id="search-page-input"
                    name="q"
                    type="search"
                    defaultValue={state.q ?? ""}
                    placeholder="Search Yellow Sapphire, Rudraksha, Amethyst, SKU..."
                    className="h-11 bg-card pl-10 pr-10"
                  />
                  {state.q ? (
                    <Link
                      href={searchHref}
                      aria-label="Clear search query"
                      className="absolute right-2.5 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
                    >
                      <X aria-hidden="true" className="size-4" />
                    </Link>
                  ) : null}
                </div>
                <Button type="submit" size="lg" className="shrink-0 sm:px-7">
                  Search
                </Button>
              </form>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                <div className="max-w-2xl space-y-2">
                  <h1 className="font-heading text-3xl font-normal tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem]">
                    Shop Collection
                  </h1>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {pricingCopy.catalogSubtitle}
                  </p>
                </div>

                {/* Inline Shop Search (preserves active filters via hidden inputs) */}
                <form
                  method="get"
                  action={shopHref}
                  role="search"
                  className="flex w-full max-w-md items-center gap-2"
                >
                  {state.category ? (
                    <input
                      type="hidden"
                      name="category"
                      value={state.category}
                    />
                  ) : null}
                  {state.sort !== "newest" ? (
                    <input type="hidden" name="sort" value={state.sort} />
                  ) : null}
                  {state.inStock ? (
                    <input type="hidden" name="inStock" value="true" />
                  ) : null}
                  {state.onSale ? (
                    <input type="hidden" name="onSale" value="true" />
                  ) : null}
                  {state.featured ? (
                    <input type="hidden" name="featured" value="true" />
                  ) : null}
                  {state.productType ? (
                    <input
                      type="hidden"
                      name="productType"
                      value={state.productType}
                    />
                  ) : null}
                  {state.minPrice !== undefined ? (
                    <input
                      type="hidden"
                      name="minPrice"
                      value={String(state.minPrice)}
                    />
                  ) : null}
                  {state.maxPrice !== undefined ? (
                    <input
                      type="hidden"
                      name="maxPrice"
                      value={String(state.maxPrice)}
                    />
                  ) : null}

                  <label htmlFor="shop-inline-search" className="sr-only">
                    Filter products by keyword or SKU
                  </label>
                  <div className="relative flex-1">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      key={state.q ?? ""}
                      id="shop-inline-search"
                      name="q"
                      type="search"
                      defaultValue={state.q ?? ""}
                      placeholder="Filter by keyword or SKU..."
                      className="h-10 bg-card pl-9 text-sm"
                    />
                  </div>
                  <Button type="submit" variant="outline" className="h-10 px-4">
                    Find
                  </Button>
                </form>
              </div>

              {categories.length > 0 ? (
                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
                  <Link
                    href={shopHref}
                    className={cn(
                      "inline-flex min-h-9 shrink-0 items-center rounded-full border px-3.5 text-xs font-medium transition-colors",
                      !state.category
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:border-accent/40 hover:bg-accent-soft hover:text-accent-soft-foreground"
                    )}
                  >
                    All Collections
                  </Link>
                  {categories.map((cat) => {
                    const isSelected = state.category === cat.slug;
                    return (
                      <Link
                        key={cat.id}
                        href={localizePath(`/categories/${cat.slug}`, country)}
                        className={cn(
                          "inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:border-accent/40 hover:bg-accent-soft hover:text-accent-soft-foreground"
                        )}
                      >
                        <span>{cat.name}</span>
                        <span
                          className={cn(
                            "tabular-nums",
                            isSelected
                              ? "text-primary-foreground/80"
                              : "text-muted-foreground"
                          )}
                        >
                          {cat.productCount}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
            </div>
          )}
        </Container>
      </section>

      {/* Main Catalog Workspace */}
      <Container className="py-8 lg:py-12">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
          <CatalogFiltersSidebar
            basePath={basePath}
            country={country}
            state={state}
            categories={categories}
            lockedCategory={category}
            activeFilterCount={activeFilterCount}
            clearAllHref={clearAllHref}
          />

          <div className="min-w-0 flex-1">
            <CatalogToolbar
              basePath={basePath}
              country={country}
              state={state}
              categories={categories}
              lockedCategory={category}
              pagination={productsResult.pagination}
              visibleCount={productsResult.items.length}
              activeFilterCount={activeFilterCount}
              activeChips={activeChips}
              clearAllHref={clearAllHref}
            />

            <div className="mt-6">
              {productsResult.isUnavailable ? (
                <StatusBanner
                  variant="warning"
                  title="Catalog is temporarily unavailable"
                >
                  We could not reach the store catalog service right now. Please
                  refresh in a moment.
                </StatusBanner>
              ) : productsResult.items.length === 0 ? (
                <EmptyState
                  icon={
                    state.q ? (
                      <Search className="size-6" />
                    ) : category ? (
                      <Compass className="size-6" />
                    ) : (
                      <Gem className="size-6" />
                    )
                  }
                  title={
                    state.q || activeFilterCount > 0
                      ? "No matching pieces found"
                      : "No pieces published in this collection yet"
                  }
                  description={
                    state.q
                      ? `No items matched "${state.q}"${
                          activeFilterCount > 0 ? " with the active filters" : ""
                        }. Try a broader keyword or explore our collections below.`
                      : activeFilterCount > 0
                        ? "Try loosening your price range, availability, or category filters to view more pieces."
                        : "Published products for this collection will appear here automatically."
                  }
                  action={
                    <div className="flex flex-col items-center gap-4">
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        {activeFilterCount > 0 ? (
                          <Link
                            href={clearAllHref}
                            className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                          >
                            Clear All Filters
                          </Link>
                        ) : state.q ? (
                          <Link
                            href={basePath}
                            className="inline-flex h-11 items-center justify-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                          >
                            Reset Search
                          </Link>
                        ) : null}

                        <Link
                          href={shopHref}
                          className="inline-flex h-11 items-center justify-center rounded-lg border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/70"
                        >
                          Browse All Products
                        </Link>
                      </div>

                      {categories.length > 0 ? (
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          {categories.slice(0, 6).map((cat) => (
                            <Link
                              key={cat.id}
                              href={localizePath(`/categories/${cat.slug}`, country)}
                              className="inline-flex min-h-9 items-center rounded-full border border-border bg-surface-subtle px-3.5 text-xs font-medium text-foreground/85 transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent-soft-foreground"
                            >
                              {cat.name}
                            </Link>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  }
                />
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-x-3.5 gap-y-7 sm:gap-x-5 sm:gap-y-9 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-6">
                    {productsResult.items.map((product, index) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        preload={index < 4}
                      />
                    ))}
                  </div>

                  <CatalogPagination
                    basePath={basePath}
                    state={state}
                    pagination={productsResult.pagination}
                    lockedCategorySlug={lockedCategorySlug}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}

export function CatalogPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading catalog">
      <div className="border-b border-border bg-surface-subtle/55">
        <Container className="py-8 sm:py-10 lg:py-12">
          <Skeleton className="mb-4 h-4 w-40" />
          <Skeleton className="h-10 w-64 max-w-full" />
          <Skeleton className="mt-3 h-5 w-96 max-w-full" />
        </Container>
      </div>

      <Container className="py-8 lg:py-12">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
          <div className="hidden w-64 shrink-0 space-y-4 rounded-2xl border border-border bg-card p-5 lg:block xl:w-72">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>

          <div className="min-w-0 flex-1 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-11 w-44 rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-x-3.5 gap-y-7 sm:gap-x-5 sm:gap-y-9 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-6">
              {Array.from({ length: 8 }).map((_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
