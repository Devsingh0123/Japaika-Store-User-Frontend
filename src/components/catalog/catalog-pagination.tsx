import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  buildCatalogHref,
  getPaginationWindow,
  type CatalogQueryState,
} from "@/lib/catalog-query";
import type { PaginationMeta } from "@/types/catalog";

export interface CatalogPaginationProps {
  basePath: string;
  state: CatalogQueryState;
  pagination: PaginationMeta;
  lockedCategorySlug?: string;
}

export function CatalogPagination({
  basePath,
  state,
  pagination,
  lockedCategorySlug,
}: CatalogPaginationProps) {
  const { page, totalPages } = pagination;
  if (totalPages <= 1) {
    return null;
  }

  const pageItems = getPaginationWindow(page, totalPages);
  const hasPrev = page > 1;
  const hasNext = page < totalPages;
  const buildOpts = { lockedCategorySlug };

  return (
    <nav
      aria-label="Pagination"
      className="mt-10 flex flex-wrap items-center justify-center gap-1.5 sm:mt-12"
    >
      {hasPrev ? (
        <Link
          href={buildCatalogHref(basePath, state, { page: page - 1 }, buildOpts)}
          rel="prev"
          aria-label="Previous page"
          className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          <span>Previous</span>
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex min-h-11 cursor-not-allowed items-center gap-1 rounded-lg border border-border/60 bg-muted/40 px-3.5 text-sm font-medium text-muted-foreground/60"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          <span>Previous</span>
        </span>
      )}

      {pageItems.map((item, index) => {
        if (item === "ellipsis") {
          return (
            <span
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="inline-flex min-h-11 min-w-9 items-center justify-center text-sm text-muted-foreground"
            >
              …
            </span>
          );
        }

        const isCurrent = item === page;
        return (
          <Link
            key={item}
            href={buildCatalogHref(basePath, state, { page: item }, buildOpts)}
            aria-label={`Page ${item}`}
            aria-current={isCurrent ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3 text-sm font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
              isCurrent
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:border-foreground/25 hover:bg-secondary/70"
            )}
          >
            {item}
          </Link>
        );
      })}

      {hasNext ? (
        <Link
          href={buildCatalogHref(basePath, state, { page: page + 1 }, buildOpts)}
          rel="next"
          aria-label="Next page"
          className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-border bg-card px-3.5 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
        >
          <span>Next</span>
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex min-h-11 cursor-not-allowed items-center gap-1 rounded-lg border border-border/60 bg-muted/40 px-3.5 text-sm font-medium text-muted-foreground/60"
        >
          <span>Next</span>
          <ChevronRight aria-hidden="true" className="size-4" />
        </span>
      )}
    </nav>
  );
}
