import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefrontCategoryBySlug } from "@/lib/api/server-catalog";
import {
  hasNonPaginationFilters,
  parseCatalogSearchParams,
  resolveCategoryBannerImages,
  type RawSearchParams,
} from "@/lib/catalog-query";
import {
  getMarketConfig,
  localizePath,
  parseCountryParam,
} from "@/lib/market";
import { siteConfig } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { StatusBanner } from "@/components/ui/status-banner";
import {
  CatalogListing,
  CatalogPageSkeleton,
} from "@/components/catalog/catalog-listing";

interface CategoryPageProps {
  params: Promise<{ country: string; slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

export async function generateMetadata({
  params,
  searchParams,
}: CategoryPageProps): Promise<Metadata> {
  const [{ country: rawCountry, slug }, resolvedSearchParams] =
    await Promise.all([params, searchParams]);
  const country = parseCountryParam(rawCountry);

  if (!country) {
    return { title: "Collection Not Found" };
  }

  const { category } = await getStorefrontCategoryBySlug(slug, country);

  if (!category) {
    return {
      title: "Collection Not Found",
    };
  }

  const market = getMarketConfig(country);
  const state = parseCatalogSearchParams(resolvedSearchParams, {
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
  const pageSuffix = !isFiltered && state.page > 1 ? `?page=${state.page}` : "";
  const canonical = `${localizePath(`/categories/${category.slug}`, country)}${pageSuffix}`;

  const { ogImageUrl } = resolveCategoryBannerImages(category);

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        "en-IN": `/in/categories/${category.slug}${pageSuffix}`,
        "en-US": `/us/categories/${category.slug}${pageSuffix}`,
      },
    },
    openGraph: {
      title,
      description,
      locale: market.ogLocale,
      url: canonical,
      ...(ogImageUrl ? { images: [ogImageUrl] } : {}),
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const [{ country: rawCountry, slug }, resolvedSearchParams] =
    await Promise.all([params, searchParams]);
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  const { category, isNotFound, isUnavailable } =
    await getStorefrontCategoryBySlug(slug, country);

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
          <Link
            href={localizePath("/products", country)}
            className="font-semibold underline"
          >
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
        basePath={localizePath(`/categories/${category.slug}`, country)}
        country={country}
        category={category}
        rawSearchParams={resolvedSearchParams}
      />
    </Suspense>
  );
}
