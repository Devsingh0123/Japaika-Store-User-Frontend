import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getBestSellerHomepageProducts,
  getFeaturedHomepageProducts,
  getNewestHomepageProducts,
} from "@/lib/api/server-catalog";
import {
  getMarketConfig,
  localizePath,
  parseCountryParam,
  type MarketCountry,
} from "@/lib/market";
import { siteConfig } from "@/lib/site";
import { HomepageJsonLd } from "@/components/seo/homepage-jsonld";
import { HeroSection, HeroSkeleton } from "@/components/home/hero-section";
import {
  CollectionMarqueeSection,
  CollectionMarqueeSkeleton,
} from "@/components/home/collection-marquee";
import {
  CategoryShowcase,
  CategoryShowcaseSkeleton,
} from "@/components/home/category-showcase";
import { ProductShelfSection } from "@/components/home/product-shelf-section";
import { EditorialSpotlightSection } from "@/components/home/editorial-spotlight-section";
import { AuthenticitySection } from "@/components/home/authenticity-section";
import {
  ExploreProductsSection,
  ExploreProductsSkeleton,
} from "@/components/home/explore-products-section";
import { StorefrontReviewsSection } from "@/components/reviews/storefront-reviews-section";
import { HomeFaqSection } from "@/components/faq";

interface CountryHomePageProps {
  params: Promise<{ country: string }>;
}

export async function generateMetadata({
  params,
}: CountryHomePageProps): Promise<Metadata> {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    return { title: "Not Found" };
  }

  const market = getMarketConfig(country);
  const canonical = localizePath("/", country);

  return {
    title: {
      absolute: `${siteConfig.name} — ${siteConfig.tagline}`,
    },
    description: siteConfig.description,
    alternates: {
      canonical,
      languages: {
        "en-IN": "/in",
        "en-US": "/us",
      },
    },
    openGraph: {
      locale: market.ogLocale,
      url: canonical,
    },
  };
}

async function HomepageCatalogBands({ country }: { country: MarketCountry }) {
  const [bestSellersResult, newArrivalsResult, featuredResult] =
    await Promise.all([
      getBestSellerHomepageProducts(country),
      getNewestHomepageProducts(country),
      getFeaturedHomepageProducts(country),
    ]);

  return (
    <>
      <ProductShelfSection
        id="best-sellers"
        headingId="best-sellers-heading"
        heading="Best Sellers"
        shelfLabel="Best sellers"
        className="bg-background py-14 lg:py-20"
        result={bestSellersResult}
      />

      <Suspense fallback={<CategoryShowcaseSkeleton />}>
        <CategoryShowcase country={country} />
      </Suspense>

      <ProductShelfSection
        id="new-arrivals"
        headingId="new-arrivals-heading"
        heading="New Arrivals"
        shelfLabel="New arrivals"
        className="bg-background py-14 lg:py-20"
        result={newArrivalsResult}
      />

      <Suspense fallback={null}>
        <EditorialSpotlightSection country={country} />
      </Suspense>

      <ProductShelfSection
        id="featured-collection"
        headingId="featured-products-heading"
        heading="Featured Collection"
        shelfLabel="Featured collection"
        className="border-y border-border/60 bg-surface-subtle/45 py-14 lg:py-20"
        result={featuredResult}
      />
    </>
  );
}

export default async function HomePage({ params }: CountryHomePageProps) {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  return (
    <>
      <HomepageJsonLd />

      <Suspense fallback={<HeroSkeleton />}>
        <HeroSection country={country} />
      </Suspense>

      <Suspense fallback={<CollectionMarqueeSkeleton />}>
        <CollectionMarqueeSection country={country} />
      </Suspense>

      <Suspense fallback={<CategoryShowcaseSkeleton />}>
        <HomepageCatalogBands country={country} />
      </Suspense>

      <AuthenticitySection country={country} />

      <Suspense fallback={<ExploreProductsSkeleton count={4} />}>
        <ExploreProductsSection country={country} />
      </Suspense>

      <Suspense fallback={null}>
        <StorefrontReviewsSection country={country} />
      </Suspense>

      <Suspense fallback={null}>
        <HomeFaqSection country={country} />
      </Suspense>
    </>
  );
}
