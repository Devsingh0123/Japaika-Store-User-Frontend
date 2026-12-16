import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays } from "lucide-react";
import { publicEnv } from "@/lib/env";
import { formatLegalDate, prepareLegalHtml } from "@/lib/legal";
import { getStorefrontLegalPageBySlug } from "@/lib/api/server-legal";
import {
  getMarketConfig,
  localizePath,
  parseCountryParam,
} from "@/lib/market";
import { stripTrailingBrandTitle } from "@/lib/product-detail";
import { extractPlainTextExcerpt } from "@/lib/rich-text";
import { siteConfig } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { StatusBanner } from "@/components/ui/status-banner";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "@/components/catalog/breadcrumbs";
import { LegalRichText } from "@/components/legal/legal-rich-text";

interface LegalPageRouteProps {
  params: Promise<{ country: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: LegalPageRouteProps): Promise<Metadata> {
  const { country: rawCountry, slug } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    return {
      title: "Policy Not Found",
      robots: { index: false, follow: false },
    };
  }

  const { legalPage } = await getStorefrontLegalPageBySlug(slug);

  if (!legalPage) {
    return {
      title: "Policy Not Found",
      robots: { index: false, follow: false },
    };
  }

  const market = getMarketConfig(country);
  const title = stripTrailingBrandTitle(legalPage.seo.title, legalPage.title);
  const description =
    legalPage.seo.description?.trim() ||
    legalPage.summary?.trim() ||
    extractPlainTextExcerpt(legalPage.content, 160) ||
    siteConfig.description;
  const canonical = localizePath(`/legal/${legalPage.slug}`, country);

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        "en-IN": `/in/legal/${legalPage.slug}`,
        "en-US": `/us/legal/${legalPage.slug}`,
      },
    },
    openGraph: {
      type: "article",
      title,
      description,
      locale: market.ogLocale,
      url: canonical,
      ...(legalPage.publishedAt ? { publishedTime: legalPage.publishedAt } : {}),
      ...(legalPage.updatedAt ? { modifiedTime: legalPage.updatedAt } : {}),
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function LegalDetailPage({ params }: LegalPageRouteProps) {
  const { country: rawCountry, slug } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  const { legalPage, isNotFound, isUnavailable } =
    await getStorefrontLegalPageBySlug(slug);

  if (isNotFound) {
    notFound();
  }

  if (isUnavailable || !legalPage) {
    return (
      <Container className="py-12 lg:py-16">
        <StatusBanner
          variant="warning"
          title="Legal page is temporarily unavailable"
        >
          We could not load this policy right now. Please refresh in a moment or{" "}
          <Link
            href={localizePath("/products", country)}
            className="font-semibold underline"
          >
            continue browsing the storefront
          </Link>
          .
        </StatusBanner>
      </Container>
    );
  }

  const preparedHtml = prepareLegalHtml(legalPage.content, legalPage.title);
  const formattedUpdated = formatLegalDate(
    legalPage.updatedAt ?? legalPage.publishedAt,
    country
  );
  const canonicalPath = localizePath(`/legal/${legalPage.slug}`, country);

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Home", href: localizePath("/", country) },
    { label: "Legal Policies", href: localizePath("/legal", country) },
    { label: legalPage.title },
  ];

  const webPageJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: legalPage.title,
    description:
      legalPage.seo.description?.trim() ||
      legalPage.summary?.trim() ||
      siteConfig.description,
    url: `${publicEnv.siteUrl}${canonicalPath}`,
    ...(legalPage.publishedAt ? { datePublished: legalPage.publishedAt } : {}),
    ...(legalPage.updatedAt ? { dateModified: legalPage.updatedAt } : {}),
    publisher: {
      "@type": "Organization",
      name: siteConfig.fullName,
      url: publicEnv.siteUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageJsonLd) }}
      />

      <div className="border-b border-border/75 bg-surface-subtle/50">
        <Container className="py-3 sm:py-3.5">
          <Breadcrumbs items={breadcrumbItems} />
        </Container>
      </div>

      <section className="py-10 sm:py-14 lg:py-16">
        <Container className="max-w-3xl">
          <article className="min-w-0">
            <header className="border-b border-border/80 pb-6 text-center">
              <h1 className="text-2xl font-semibold uppercase tracking-[0.06em] text-foreground sm:text-3xl">
                {legalPage.title}
              </h1>
              {legalPage.summary ? (
                <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
                  {legalPage.summary}
                </p>
              ) : null}
              {formattedUpdated ? (
                <p className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarDays
                    aria-hidden="true"
                    className="size-3.5 text-accent"
                  />
                  <span>Last updated {formattedUpdated}</span>
                </p>
              ) : null}
            </header>

            {preparedHtml ? (
              <div className="pt-7">
                <LegalRichText html={preparedHtml} />
              </div>
            ) : (
              <p className="pt-7 text-center text-sm text-muted-foreground">
                This policy is published with no additional body content yet.
              </p>
            )}
          </article>
        </Container>
      </section>
    </>
  );
}
