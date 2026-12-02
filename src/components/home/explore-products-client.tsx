"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { ArrowRight, Loader2, RefreshCw } from "lucide-react";
import { catalogApi } from "@/lib/api/catalog.api";
import { localizePath, type MarketCountry } from "@/lib/market";
import { queryKeys } from "@/lib/query/query-keys";
import { cn } from "@/lib/utils";
import type {
  CategoryItem,
  PaginatedProductsData,
  ProductListItem,
} from "@/types/catalog";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/catalog/product-card";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { StatusBanner } from "@/components/ui/status-banner";

const PAGE_SIZE = 8;

export interface ExploreProductsClientProps {
  country: MarketCountry;
  categories: CategoryItem[];
  initialPage: PaginatedProductsData;
  initialUnavailable?: boolean;
}

/**
 * Interactive Explore All section backed by server-side pagination and
 * Load More fetching via TanStack Query `useInfiniteQuery`.
 */
export function ExploreProductsClient({
  country,
  categories,
  initialPage,
  initialUnavailable = false,
}: ExploreProductsClientProps) {
  const pillGroupId = useId();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filterCategories = useMemo(
    () =>
      categories
        .filter((category) => category.productCount > 0)
        .slice(0, 5),
    [categories]
  );

  const isDefaultAllView = selectedCategory === null;

  const queryParams = {
    country,
    ...(selectedCategory ? { category: selectedCategory } : {}),
    limit: PAGE_SIZE,
    sort: "newest" as const,
  };

  const {
    data,
    isLoading,
    isPlaceholderData,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteQuery({
    queryKey: [...queryKeys.catalog.products(queryParams), "infinite"],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      catalogApi.getProducts(
        {
          ...queryParams,
          page: pageParam,
        },
        signal
      ),
    getNextPageParam: (lastPage) =>
      lastPage.pagination.page < lastPage.pagination.totalPages
        ? lastPage.pagination.page + 1
        : undefined,
    initialData:
      isDefaultAllView && !initialUnavailable && initialPage.items.length > 0
        ? {
            pages: [initialPage],
            pageParams: [1],
          }
        : undefined,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  const items = useMemo(() => {
    const pages = data?.pages ?? [];
    const seen = new Set<string>();
    const combined: ProductListItem[] = [];
    for (const page of pages) {
      for (const item of page.items) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          combined.push(item);
        }
      }
    }
    return combined;
  }, [data?.pages]);

  const totalItems =
    data?.pages[data.pages.length - 1]?.pagination.totalItems ??
    initialPage.pagination.totalItems;

  const fullCatalogHref = selectedCategory
    ? localizePath(`/categories/${selectedCategory}`, country)
    : localizePath("/products", country);

  if (!isLoading && !isError && items.length === 0 && isDefaultAllView) {
    return null;
  }

  return (
    <section
      id="explore-products"
      aria-labelledby="explore-products-heading"
      className="scroll-mt-20 border-t border-border/60 bg-surface-subtle/45 py-14 lg:py-20"
    >
      <Container>
        <div className="flex items-baseline justify-between gap-4">
          <h2
            id="explore-products-heading"
            className="font-editorial text-[2rem] leading-[1.08] tracking-[-0.015em] text-foreground sm:text-[2.4rem]"
          >
            Explore All
          </h2>

          <Link
            href={fullCatalogHref}
            className="group inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <span>Full catalog</span>
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        {/* Clean Underline Tab Strip */}
        {filterCategories.length > 0 ? (
          <div
            role="group"
            aria-label="Filter explore products by collection"
            className="no-scrollbar mt-5 flex items-center gap-6 overflow-x-auto border-b border-border/70"
          >
            {[
              { slug: null as string | null, name: "All" },
              ...filterCategories.map((cat) => ({
                slug: cat.slug,
                name: cat.name,
              })),
            ].map((tab) => {
              const isActive = selectedCategory === tab.slug;
              return (
                <button
                  key={tab.slug ?? "all"}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedCategory(tab.slug)}
                  className={cn(
                    "relative shrink-0 cursor-pointer pb-2.5 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 outline-none focus-visible:text-foreground",
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span>{tab.name}</span>
                  {isActive ? (
                    <motion.span
                      layoutId={`${pillGroupId}-active-explore-tab`}
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-px h-[1.5px] bg-foreground"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Grid / Loading / Error */}
        <div className="mt-7 lg:mt-8">
          {isLoading && items.length === 0 ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: PAGE_SIZE }).map((_, index) => (
                <ProductCardSkeleton key={index} />
              ))}
            </div>
          ) : isError && items.length === 0 ? (
            <StatusBanner
              variant="warning"
              title="Unable to load products right now"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  Please try refreshing in a moment or open the catalog page.
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void refetch()}
                >
                  <RefreshCw aria-hidden="true" className="size-3.5" />
                  <span>Retry</span>
                </Button>
              </div>
            </StatusBanner>
          ) : (
            <div
              className={cn(
                "grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity duration-200 sm:gap-x-6 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4",
                isPlaceholderData && "opacity-65"
              )}
            >
              {items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>

        {/* Load More Pagination Controls (shown only when additional pages remain) */}
        {items.length > 0 && hasNextPage ? (
          <div className="mt-10 flex flex-col items-center gap-3 text-center">
            {totalItems > 0 ? (
              <p className="text-xs font-medium text-muted-foreground tabular-nums">
                Showing {items.length} of {totalItems}
              </p>
            ) : null}

            {isError ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => void fetchNextPage()}
                className="min-h-11 gap-2 rounded-lg px-7"
              >
                <RefreshCw aria-hidden="true" className="size-4" />
                <span>Retry Loading More</span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={isFetchingNextPage}
                onClick={() => void fetchNextPage()}
                className="min-h-11 gap-2 rounded-lg border-foreground/15 bg-card px-8 text-[13px] font-semibold text-foreground shadow-none hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                {isFetchingNextPage ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    <span>Loading…</span>
                  </>
                ) : (
                  <span>Load More</span>
                )}
              </Button>
            )}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
