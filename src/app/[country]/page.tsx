import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getMarketConfig,
  localizePath,
  parseCountryParam,
} from "@/lib/market";
import { siteConfig } from "@/lib/site";
import { HomepageJsonLd } from "@/components/seo/homepage-jsonld";
import { HeroSection, HeroSkeleton } from "@/components/home/hero-section";
import {
  CategoryShowcase,
  CategoryShowcaseSkeleton,
} from "@/components/home/category-showcase";
import {
  FeaturedProductsSection,
  ProductGridSkeleton,
} from "@/components/home/featured-products";
import { PromoBannerSection } from "@/components/home/promo-banner-section";
import { NewArrivalsSection } from "@/components/home/new-arrivals-section";
import { AuthenticitySection } from "@/components/home/authenticity-section";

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

      <Suspense fallback={<CategoryShowcaseSkeleton />}>
        <CategoryShowcase country={country} />
      </Suspense>

      <Suspense fallback={<ProductGridSkeleton count={4} />}>
        <FeaturedProductsSection country={country} />
      </Suspense>

      <Suspense fallback={null}>
        <PromoBannerSection country={country} />
      </Suspense>

      <Suspense fallback={null}>
        <NewArrivalsSection country={country} />
      </Suspense>

      <AuthenticitySection country={country} />
    </>
  );
}
