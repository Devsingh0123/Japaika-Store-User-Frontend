import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Gem, Mail, Tag } from "lucide-react";
import { getStorefrontCategories } from "@/lib/api/server-catalog";
import {
  DEFAULT_COUNTRY,
  getMarketPricingCopy,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { siteConfig } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { Separator } from "@/components/ui/separator";
import { BrandLogo } from "@/components/layout/brand-logo";

const MAX_FOOTER_CATEGORIES = 6;

export interface SiteFooterProps {
  country?: MarketCountry;
}

export async function SiteFooter({
  country = DEFAULT_COUNTRY,
}: SiteFooterProps) {
  const { categories } = await getStorefrontCategories(country);
  const visibleCategories = categories.slice(0, MAX_FOOTER_CATEGORIES);
  const currentYear = new Date().getFullYear();
  const pricingCopy = getMarketPricingCopy(country);
  const homeHref = localizePath("/", country);

  return (
    <footer className="border-t border-border bg-surface-subtle text-foreground">
      <Container className="py-12 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Column 1: Official Japaika Brand & Ethical Notice */}
          <div className="space-y-5 lg:col-span-4">
            <BrandLogo size="lg" href={homeHref} />
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              {siteConfig.description}
            </p>
            {siteConfig.socialLinks.length > 0 ? (
              <div className="space-y-2.5 pt-1">
                <p className="text-xs font-semibold text-foreground">
                  Connect with Japaika
                </p>
                <nav
                  aria-label="Japaika social media"
                  className="flex flex-wrap items-center gap-2.5"
                >
                  {siteConfig.socialLinks.map((social) => (
                    <a
                      key={social.name}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.ariaLabel}
                      title={social.name}
                      className="inline-flex size-11 items-center justify-center rounded-lg border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-xs focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35 lg:size-10"
                    >
                      <Image
                        src={social.iconSrc}
                        alt=""
                        aria-hidden="true"
                        width={20}
                        height={20}
                        loading="eager"
                        className="size-5 object-contain"
                      />
                    </a>
                  ))}
                </nav>
              </div>
            ) : null}
            <p
              id="ethical-disclaimer"
              className="max-w-sm scroll-mt-20 text-xs leading-relaxed text-muted-foreground/90"
            >
              {siteConfig.ethicalDisclaimer}
            </p>
          </div>

          {/* Column 2: Dynamic Categories */}
          <nav
            aria-label="Footer shop navigation"
            className="space-y-3 lg:col-span-2"
          >
            <h2 className="font-sans text-sm font-semibold text-foreground">
              Shop
            </h2>
            <ul className="space-y-1">
              <li>
                <Link
                  href={localizePath("/products", country)}
                  className="inline-flex min-h-11 items-center rounded-sm text-sm text-muted-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 lg:min-h-8"
                >
                  All Products
                </Link>
              </li>
              {visibleCategories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={localizePath(`/categories/${category.slug}`, country)}
                    className="inline-flex min-h-11 items-center rounded-sm text-sm text-muted-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 lg:min-h-8"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Column 3: Customer Care */}
          <nav
            aria-label="Footer customer care navigation"
            className="space-y-3 lg:col-span-3"
          >
            <h2 className="font-sans text-sm font-semibold text-foreground">
              Customer Care
            </h2>
            <ul className="space-y-1">
              {siteConfig.footerCareLinks.map((item) => (
                <li key={item.href}>
                  {item.href.startsWith("mailto:") ? (
                    <a
                      href={item.href}
                      className="inline-flex min-h-11 items-center rounded-sm text-sm text-muted-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 lg:min-h-8"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <Link
                      href={localizePath(item.href, country)}
                      className="inline-flex min-h-11 items-center rounded-sm text-sm text-muted-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 lg:min-h-8"
                    >
                      {item.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
            <div className="pt-2 text-xs text-muted-foreground">
              <a
                href={`mailto:${siteConfig.supportEmail}`}
                className="inline-flex min-h-8 items-center rounded-sm font-medium text-foreground underline-offset-4 hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                {siteConfig.supportEmail}
              </a>
              <p className="mt-0.5">{siteConfig.supportHours}</p>
            </div>
          </nav>

          {/* Column 4: Updates & Inquiries */}
          <div className="space-y-3 lg:col-span-3">
            <h2 className="font-sans text-sm font-semibold text-foreground">
              Updates &amp; Inquiries
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Newsletter subscriptions are not active yet. For product details,
              care questions, or catalog inquiries, reach our team directly by
              email.
            </p>
            <div className="pt-0.5">
              <a
                href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent("Japaika Store Inquiry")}`}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35"
              >
                <Mail aria-hidden="true" className="size-4 text-accent" />
                <span>Email {siteConfig.supportEmail}</span>
              </a>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Email updates will open once subscriptions are enabled.
            </p>
          </div>
        </div>

        <Separator className="my-8" />

        {/* Store Standards & Legal Bottom Bar */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Gem aria-hidden="true" className="size-4 text-accent" />
              Curated Spiritual Craft
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Tag aria-hidden="true" className="size-4 text-primary" />
              {pricingCopy.footerTrustItem}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2
                aria-hidden="true"
                className="size-4 text-success"
              />
              Ethical Cultural Guidance
            </span>
          </div>

          <div className="flex flex-col gap-3 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
            <nav
              aria-label="Legal links"
              className="flex flex-wrap items-center gap-x-5 gap-y-1"
            >
              {siteConfig.footerLegalLinks.map((item) => (
                <Link
                  key={item.href}
                  href={localizePath(item.href, country)}
                  className="inline-flex min-h-11 items-center rounded-sm transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 lg:min-h-0"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <p>© {currentYear} {siteConfig.name}. All rights reserved.</p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
