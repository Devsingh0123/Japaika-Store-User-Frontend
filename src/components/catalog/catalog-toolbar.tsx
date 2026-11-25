"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  buildCatalogHref,
  CATALOG_SORT_OPTIONS,
  type ActiveFilterChip,
  type CatalogQueryState,
} from "@/lib/catalog-query";
import { DEFAULT_COUNTRY, type MarketCountry } from "@/lib/market";
import type {
  CategoryDetail,
  CategoryItem,
  PaginationMeta,
  ProductSortOption,
} from "@/types/catalog";
import { CatalogMobileFilters } from "@/components/catalog/catalog-filters";

export interface CatalogToolbarProps {
  basePath: string;
  country?: MarketCountry;
  state: CatalogQueryState;
  categories: CategoryItem[];
  lockedCategory?: CategoryDetail;
  pagination: PaginationMeta;
  visibleCount: number;
  activeFilterCount: number;
  activeChips: ActiveFilterChip[];
  clearAllHref: string;
}

export function CatalogToolbar({
  basePath,
  country = DEFAULT_COUNTRY,
  state,
  categories,
  lockedCategory,
  pagination,
  visibleCount,
  activeFilterCount,
  activeChips,
  clearAllHref,
}: CatalogToolbarProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const startItem =
    visibleCount > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0;
  const endItem =
    visibleCount > 0 ? startItem + visibleCount - 1 : 0;

  const summaryText =
    pagination.totalItems === 0 || visibleCount === 0
      ? "No pieces match the current selection"
      : `Showing ${startItem}–${endItem} of ${pagination.totalItems} ${
          pagination.totalItems === 1 ? "piece" : "pieces"
        }`;

  const handleSortChange = (nextSort: ProductSortOption) => {
    const nextHref = buildCatalogHref(
      basePath,
      state,
      { sort: nextSort },
      { lockedCategorySlug: lockedCategory?.slug }
    );
    startTransition(() => {
      router.push(nextHref, { scroll: false });
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <CatalogMobileFilters
            basePath={basePath}
            country={country}
            state={state}
            categories={categories}
            lockedCategory={lockedCategory}
            activeFilterCount={activeFilterCount}
            clearAllHref={clearAllHref}
          />

          <p
            aria-live="polite"
            className="text-sm text-muted-foreground tabular-nums"
          >
            {summaryText}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label
            htmlFor="catalog-sort-select"
            className="text-xs font-medium text-muted-foreground sm:text-sm"
          >
            Sort by
          </label>
          <div className="relative">
            <select
              id="catalog-sort-select"
              value={state.sort}
              disabled={isPending}
              onChange={(event) =>
                handleSortChange(event.target.value as ProductSortOption)
              }
              className={cn(
                "h-11 appearance-none rounded-lg border border-input bg-card pr-9 pl-3.5 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 focus-visible:border-ring focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25",
                isPending && "opacity-60"
              )}
            >
              {CATALOG_SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
          </div>
        </div>
      </div>

      {activeChips.length > 0 ? (
        <div
          aria-label="Active filters"
          className="flex flex-wrap items-center gap-2"
        >
          {activeChips.map((chip) => (
            <Link
              key={chip.key}
              href={chip.removeHref}
              aria-label={`Remove filter: ${chip.label}`}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent-soft-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <span>{chip.label}</span>
              <X aria-hidden="true" className="size-3.5 text-muted-foreground" />
            </Link>
          ))}

          <Link
            href={clearAllHref}
            className="inline-flex min-h-9 items-center px-2 text-xs font-semibold text-accent underline-offset-4 hover:underline"
          >
            Clear all
          </Link>
        </div>
      ) : null}
    </div>
  );
}
