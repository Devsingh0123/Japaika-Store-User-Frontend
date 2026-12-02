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
import { FaqSectionSkeleton, ServerFaqSection } from "@/components/faq";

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

      <Suspense
        fallback={
          <FaqSectionSkeleton
            layout="split"
            count={5}
            showCategoryFilter={false}
            className="bg-background"
          />
        }
      >
        <ServerFaqSection
          id="faq"
          eyebrow="Questions & Clarity"
          title="Common Questions"
          description="Quick answers on authenticity, regional pricing, ordering, and care for your sacred pieces."
          layout="split"
          limit={5}
          showCategoryFilter={false}
          showSearch={false}
          showCategoryBadge={false}
          defaultOpenFirst={true}
          allowMultiple={false}
          hideWhenEmpty={true}
          includeJsonLd={false}
          ctaHref={localizePath("/faq", country)}
          ctaLabel="View All FAQs"
          className="bg-background"
        />
      </Suspense>
    </>
  );
}
