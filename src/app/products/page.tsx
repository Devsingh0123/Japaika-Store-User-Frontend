import { Suspense } from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/lib/site";
import {
  hasNonPaginationFilters,
  parseCatalogSearchParams,
  type RawSearchParams,
} from "@/lib/catalog-query";
import {
  CatalogListing,
  CatalogPageSkeleton,
} from "@/components/catalog/catalog-listing";

interface ProductsPageProps {
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const state = parseCatalogSearchParams(await searchParams);
  const title =
    state.page > 1
      ? `Shop Collection — Page ${state.page}`
      : "Shop Collection";
  const isFiltered = hasNonPaginationFilters(state);
  const canonical =
    !isFiltered && state.page > 1
      ? `/products?page=${state.page}`
      : "/products";

  return {
    title,
    description: siteConfig.description,
    alternates: { canonical },
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const resolvedSearchParams = await searchParams;

  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <CatalogListing
        mode="shop"
        basePath="/products"
        rawSearchParams={resolvedSearchParams}
      />
    </Suspense>
  );
}
