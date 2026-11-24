import { Suspense } from "react";
import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: `${siteConfig.name} — ${siteConfig.tagline}`,
  description: siteConfig.description,
  alternates: {
    canonical: "/",
  },
};

export default function HomePage() {
  return (
    <>
      <HomepageJsonLd />

      <Suspense fallback={<HeroSkeleton />}>
        <HeroSection />
      </Suspense>

      <Suspense fallback={<CategoryShowcaseSkeleton />}>
        <CategoryShowcase />
      </Suspense>

      <Suspense fallback={<ProductGridSkeleton count={4} />}>
        <FeaturedProductsSection />
      </Suspense>

      <Suspense fallback={null}>
        <PromoBannerSection />
      </Suspense>

      <Suspense fallback={null}>
        <NewArrivalsSection />
      </Suspense>

      <AuthenticitySection />
    </>
  );
}
