import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getStorefrontFaqs } from "@/lib/api/server-faq";
import {
  getMarketConfig,
  localizePath,
  parseCountryParam,
} from "@/lib/market";
import { Container } from "@/components/ui/container";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "@/components/catalog/breadcrumbs";
import { FaqSectionSkeleton, ServerFaqSection } from "@/components/faq";

interface FaqPageProps {
  params: Promise<{ country: string }>;
}

const FAQ_PAGE_DESCRIPTION =
  "Find clear answers about gemstone & Rudraksha authenticity, care guidelines, regional pricing, ordering, and shipping at Japaika.";

export async function generateMetadata({
  params,
}: FaqPageProps): Promise<Metadata> {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    return { title: "Frequently Asked Questions" };
  }

  const market = getMarketConfig(country);
  const { items } = await getStorefrontFaqs({ limit: 50 });
  const canonical = localizePath("/faq", country);

  return {
    title: "Frequently Asked Questions",
    description: FAQ_PAGE_DESCRIPTION,
    alternates: {
      canonical,
      languages: {
        "en-IN": "/in/faq",
        "en-US": "/us/faq",
      },
    },
    openGraph: {
      type: "website",
      title: "Frequently Asked Questions",
      description: FAQ_PAGE_DESCRIPTION,
      locale: market.ogLocale,
      url: canonical,
    },
    robots: {
      index: items.length > 0,
      follow: true,
    },
  };
}

export default async function FaqPage({ params }: FaqPageProps) {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Home", href: localizePath("/", country) },
    { label: "FAQs" },
  ];

  return (
    <>
      <div className="border-b border-border/75 bg-surface-subtle/50">
        <Container className="py-3 sm:py-3.5">
          <Breadcrumbs items={breadcrumbItems} />
        </Container>
      </div>

      <Suspense
        fallback={
          <FaqSectionSkeleton
            layout="centered"
            count={6}
            className="py-10 sm:py-14 lg:py-16"
          />
        }
      >
        <ServerFaqSection
          headingAs="h1"
          eyebrow="Help & Guidance"
          title="Frequently Asked Questions"
          description="Browse answers about authenticity, gemstone & Rudraksha care, regional pricing, ordering, and shipping."
          layout="centered"
          limit={50}
          showCategoryFilter={true}
          showSearch={true}
          defaultOpenFirst={true}
          allowMultiple={false}
          hideWhenEmpty={false}
          includeJsonLd={true}
          showSupportPrompt={true}
          className="py-10 sm:py-14 lg:py-16"
        />
      </Suspense>
    </>
  );
}
