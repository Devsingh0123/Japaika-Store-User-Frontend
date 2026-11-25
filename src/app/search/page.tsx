import type { Metadata } from "next";
import {
  parseCatalogSearchParams,
  type RawSearchParams,
} from "@/lib/catalog-query";
import { CatalogListing } from "@/components/catalog/catalog-listing";

interface SearchPageProps {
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

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const resolvedSearchParams = await searchParams;

  return (
    <CatalogListing
      mode="search"
      basePath="/search"
      rawSearchParams={resolvedSearchParams}
    />
  );
}
