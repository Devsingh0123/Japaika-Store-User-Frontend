import { Suspense } from "react";
import type { Metadata } from "next";
import { siteConfig } from "@/lib/site";
import { HomepageJsonLd } from "@/components/seo/homepage-jsonld";
import { HeroSection, HeroSkeleton } from "@/components/home/hero-section";
import { ValuePillars } from "@/components/home/value-pillars";
import {
  CategoryShowcase,
  CategoryShowcaseSkeleton,
} from "@/components/home/category-showcase";
import {
  FeaturedProductsSection,
  ProductGridSkeleton,
} from "@/components/home/featured-products";
import { AuthenticitySection } from "@/components/home/authenticity-section";
import { NewArrivalsSection } from "@/components/home/new-arrivals-section";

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

      <ValuePillars />

      <Suspense fallback={<CategoryShowcaseSkeleton />}>
        <CategoryShowcase />
      </Suspense>

      <Suspense fallback={<ProductGridSkeleton count={4} />}>
        <FeaturedProductsSection />
      </Suspense>

      <AuthenticitySection />

      <Suspense fallback={null}>
        <NewArrivalsSection />
      </Suspense>
    </>
  );
}
