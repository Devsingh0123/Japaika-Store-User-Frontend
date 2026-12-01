import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Mail, Sparkles } from "lucide-react";
import { localizePath, parseCountryParam } from "@/lib/market";
import { getComingSoonFeature, siteConfig } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

interface ComingSoonPageProps {
  params: Promise<{ country: string }>;
  searchParams: Promise<{ feature?: string | string[] }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: ComingSoonPageProps): Promise<Metadata> {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);
  const { feature } = await searchParams;
  const featureInfo = getComingSoonFeature(feature);

  if (!country) {
    return { title: featureInfo.title };
  }

  return {
    title: `${featureInfo.title} — Coming Soon`,
    description: featureInfo.description,
    alternates: {
      canonical: localizePath("/coming-soon", country),
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ComingSoonPage({
  params,
  searchParams,
}: ComingSoonPageProps) {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  const { feature } = await searchParams;
  const featureInfo = getComingSoonFeature(feature);
  const homeHref = localizePath("/", country);
  const shopHref = localizePath("/products", country);

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-background via-surface-subtle/35 to-background py-16 sm:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-72 w-[30rem] -translate-x-1/2 rounded-full bg-accent/6 blur-3xl"
      />

      <Container className="relative z-10 max-w-2xl">
        <div className="mx-auto flex flex-col items-center text-center">
          <div
            className={cn(
              "flex size-14 items-center justify-center rounded-2xl shadow-xs",
              featureInfo.darkBadgeIcon
                ? "bg-primary text-primary-foreground"
                : "bg-surface-subtle text-accent"
            )}
          >
            {featureInfo.iconSrc ? (
              <Image
                src={featureInfo.iconSrc}
                alt=""
                aria-hidden="true"
                width={26}
                height={26}
                unoptimized
                className="size-6 object-contain"
              />
            ) : (
              <Sparkles aria-hidden="true" className="size-6 text-accent" />
            )}
          </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
            Coming Soon
          </p>

          <h1 className="mt-2 font-heading text-4xl font-normal tracking-tight text-foreground sm:text-5xl">
            {featureInfo.title}
          </h1>

          <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
            {featureInfo.description}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href={shopHref}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <span>Explore Collections</span>
              <ArrowRight aria-hidden="true" className="size-4 text-gold" />
            </Link>

            <Link
              href={homeHref}
              className="inline-flex h-11 items-center rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:border-accent/40 hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              Return Home
            </Link>
          </div>

          <a
            href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent(`${featureInfo.title} Inquiry`)}`}
            className="mt-7 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-accent"
          >
            <Mail aria-hidden="true" className="size-3.5 text-accent" />
            <span>{siteConfig.supportEmail}</span>
          </a>
        </div>
      </Container>
    </section>
  );
}
