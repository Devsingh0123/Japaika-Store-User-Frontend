import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getMarketConfig,
  localizePath,
  parseCountryParam,
} from "@/lib/market";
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
  params: Promise<{ country: string }>;
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({
  params,
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const [{ country: rawCountry }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const country = parseCountryParam(rawCountry);

  if (!country) {
    return { title: "Not Found" };
  }

  const market = getMarketConfig(country);
  const state = parseCatalogSearchParams(resolvedSearchParams);
  const title =
    state.page > 1
      ? `Shop Collection — Page ${state.page}`
      : "Shop Collection";
  const isFiltered = hasNonPaginationFilters(state);
  const pageSuffix = !isFiltered && state.page > 1 ? `?page=${state.page}` : "";
  const canonical = `${localizePath("/products", country)}${pageSuffix}`;

  return {
    title,
    description: siteConfig.description,
    alternates: {
      canonical,
      languages: {
        "en-IN": `/in/products${pageSuffix}`,
        "en-US": `/us/products${pageSuffix}`,
      },
    },
    openGraph: {
      locale: market.ogLocale,
      url: canonical,
    },
  };
}

export default async function ProductsPage({
  params,
  searchParams,
}: ProductsPageProps) {
  const [{ country: rawCountry }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <CatalogListing
        mode="shop"
        basePath={localizePath("/products", country)}
        country={country}
        rawSearchParams={resolvedSearchParams}
      />
    </Suspense>
  );
}
