import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays, FileText, Scale } from "lucide-react";
import { formatLegalDate } from "@/lib/legal";
import { getStorefrontLegalPages } from "@/lib/api/server-legal";
import {
  getMarketConfig,
  localizePath,
  parseCountryParam,
} from "@/lib/market";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBanner } from "@/components/ui/status-banner";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "@/components/catalog/breadcrumbs";

interface LegalDirectoryPageProps {
  params: Promise<{ country: string }>;
}

export async function generateMetadata({
  params,
}: LegalDirectoryPageProps): Promise<Metadata> {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    return { title: "Legal & Corporate Policies" };
  }

  const market = getMarketConfig(country);
  const { items } = await getStorefrontLegalPages();
  const canonical = localizePath("/legal", country);
  const description =
    "Read Japaika's published legal policies, terms, privacy commitments, and customer care disclosures.";

  return {
    title: "Legal & Corporate Policies",
    description,
    alternates: {
      canonical,
      languages: {
        "en-IN": "/in/legal",
        "en-US": "/us/legal",
      },
    },
    openGraph: {
      type: "website",
      title: "Legal & Corporate Policies",
      description,
      locale: market.ogLocale,
      url: canonical,
    },
    robots: {
      index: items.length > 0,
      follow: true,
    },
  };
}

export default async function LegalDirectoryPage({
  params,
}: LegalDirectoryPageProps) {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  const { items, isUnavailable } = await getStorefrontLegalPages();

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Home", href: localizePath("/", country) },
    { label: "Legal Policies" },
  ];

  return (
    <>
      <div className="border-b border-border/75 bg-surface-subtle/50">
        <Container className="py-3 sm:py-3.5">
          <Breadcrumbs items={breadcrumbItems} />
        </Container>
      </div>

      <section className="py-10 sm:py-14 lg:py-16">
        <Container className="max-w-4xl">
          <header className="border-b border-border/80 pb-6 text-center">
            <h1 className="text-2xl font-semibold uppercase tracking-[0.06em] text-foreground sm:text-3xl">
              Legal &amp; Corporate Policies
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
              Explore Japaika&apos;s published policies and customer governance
              standards.
            </p>
          </header>

          {isUnavailable ? (
            <div className="pt-8">
              <StatusBanner
                variant="warning"
                title="Legal directory is temporarily unavailable"
              >
                We could not retrieve published policies right now. Please try
                again shortly or{" "}
                <Link
                  href={localizePath("/products", country)}
                  className="font-semibold underline"
                >
                  browse our collections
                </Link>
                .
              </StatusBanner>
            </div>
          ) : items.length === 0 ? (
            <div className="pt-8">
              <EmptyState
                icon={<Scale aria-hidden="true" className="size-6" />}
                title="No published legal pages yet"
                description="Published policies and disclosures will appear here automatically once available."
                action={
                  <Link
                    href={localizePath("/products", country)}
                    className="inline-flex h-10 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    Explore Collections
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 pt-8 sm:grid-cols-2">
              {items.map((item) => {
                const updatedLabel = formatLegalDate(
                  item.updatedAt ?? item.publishedAt,
                  country
                );

                return (
                  <Link
                    key={item.id}
                    href={localizePath(`/legal/${item.slug}`, country)}
                    className="group flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/45 hover:shadow-xs focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="inline-flex size-10 items-center justify-center rounded-xl bg-surface-subtle text-accent">
                          <FileText aria-hidden="true" className="size-5" />
                        </span>
                        <ArrowRight
                          aria-hidden="true"
                          className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-accent"
                        />
                      </div>

                      <h2 className="mt-4 text-lg font-semibold tracking-tight text-foreground transition-colors group-hover:text-accent sm:text-xl">
                        {item.title}
                      </h2>

                      {item.summary ? (
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                          {item.summary}
                        </p>
                      ) : null}
                    </div>

                    {updatedLabel ? (
                      <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays
                          aria-hidden="true"
                          className="size-3.5 text-accent/80"
                        />
                        <span>Updated {updatedLabel}</span>
                      </p>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
