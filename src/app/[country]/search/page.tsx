import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  parseCatalogSearchParams,
  type RawSearchParams,
} from "@/lib/catalog-query";
import { localizePath, parseCountryParam } from "@/lib/market";
import { CatalogListing } from "@/components/catalog/catalog-listing";

interface SearchPageProps {
  params: Promise<{ country: string }>;
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const { q } = parseCatalogSearchParams(await searchParams);

  return {
    title: q ? `Search: "${q}"` : "Search Collection",
    description: q
      ? `Search results for ${q} across Japaika gemstones, Rudraksha, bracelets, and sacred essentials.`
      : "Search gemstones, Rudraksha, bracelets, and traditional spiritual essentials on Japaika.",
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function SearchPage({
  params,
  searchParams,
}: SearchPageProps) {
  const [{ country: rawCountry }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  return (
    <CatalogListing
      mode="search"
      basePath={localizePath("/search", country)}
      country={country}
      rawSearchParams={resolvedSearchParams}
    />
  );
}
