import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefrontCategoryBySlug } from "@/lib/api/server-catalog";
import {
  hasNonPaginationFilters,
  parseCatalogSearchParams,
  type RawSearchParams,
} from "@/lib/catalog-query";
import { siteConfig } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { StatusBanner } from "@/components/ui/status-banner";
import {
  CatalogListing,
  CatalogPageSkeleton,
} from "@/components/catalog/catalog-listing";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({
  params,
  searchParams,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { category } = await getStorefrontCategoryBySlug(slug);

  if (!category) {
    return {
      title: "Collection Not Found",
    };
  }

  const state = parseCatalogSearchParams(await searchParams, {
    lockedCategorySlug: category.slug,
  });
  const rawSeoTitle = category.seo.title?.trim();
  const baseTitle =
    rawSeoTitle?.replace(/\s*[|—–-]\s*japaika$/i, "").trim() || category.name;
  const title =
    state.page > 1 ? `${baseTitle} — Page ${state.page}` : baseTitle;
  const description =
    category.seo.description?.trim() ||
    category.description?.trim() ||
    siteConfig.description;

  const isFiltered = hasNonPaginationFilters(state, {
    lockedCategorySlug: category.slug,
  });
  const canonical =
    !isFiltered && state.page > 1
      ? `/categories/${category.slug}?page=${state.page}`
      : `/categories/${category.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      ...(category.imageUrl ? { images: [category.imageUrl] } : {}),
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const { category, isNotFound, isUnavailable } =
    await getStorefrontCategoryBySlug(slug);

  if (isNotFound) {
    notFound();
  }

  if (isUnavailable || !category) {
    return (
      <Container className="py-12 lg:py-16">
        <StatusBanner
          variant="warning"
          title="Collection is temporarily unavailable"
        >
          We could not load this collection right now. You can{" "}
          <Link href="/products" className="font-semibold underline">
            browse all products
          </Link>{" "}
          or refresh in a moment.
        </StatusBanner>
      </Container>
    );
  }

  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <CatalogListing
        mode="category"
        basePath={`/categories/${category.slug}`}
        category={category}
        rawSearchParams={resolvedSearchParams}
      />
    </Suspense>
  );
}
