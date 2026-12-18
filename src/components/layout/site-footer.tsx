import Image from "next/image";
import Link from "next/link";
import { HelpCircle, Mail } from "lucide-react";
import { getStorefrontCategories } from "@/lib/api/server-catalog";
import { getStorefrontLegalPages } from "@/lib/api/server-legal";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { buildComingSoonHref, siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { BrandLogo } from "@/components/layout/brand-logo";
import {
  CopyEmailButton,
  FooterNavGroup,
  type FooterNavLink,
} from "@/components/layout/footer-interactive";

export interface SiteFooterProps {
  country?: MarketCountry;
}

export async function SiteFooter({
  country = DEFAULT_COUNTRY,
}: SiteFooterProps) {
  const [{ categories }, { items: legalPages }] = await Promise.all([
    getStorefrontCategories(country),
    getStorefrontLegalPages(),
  ]);
  const homeHref = localizePath("/", country);
  const comingSoonPath = (featureId: string) =>
    localizePath(buildComingSoonHref(featureId), country);

  const shopLinks: FooterNavLink[] = categories.map((category) => ({
    label: category.name,
    href: localizePath(`/categories/${category.slug}`, country),
  }));
  const hasShopLinks = shopLinks.length > 0;

  const corporateLinks: FooterNavLink[] = legalPages.map((page) => ({
    label: page.title,
    href: localizePath(`/legal/${page.slug}`, country),
  }));
  const hasCorporateLinks = corporateLinks.length > 0;

  const whatsappTargetHref = siteConfig.whatsappHref ?? comingSoonPath("whatsapp");
  const isWhatsappExternal = Boolean(siteConfig.whatsappHref);
  const whatsappContent = (
    <>
      <Image
        src={siteConfig.brandAssets.whatsappIcon}
        alt=""
        aria-hidden="true"
        width={18}
        height={18}
        unoptimized
        loading="eager"
        className="size-[18px] shrink-0 object-contain"
      />
      <span>WhatsApp</span>
    </>
  );
  const contactLinkClassName =
    "group relative inline-flex min-h-9 items-center gap-2 py-1 text-sm text-muted-foreground transition-colors duration-200 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40";

  return (
    <footer className="relative overflow-hidden bg-[#f7f5ef] text-foreground">
      {/* Seamless Upper Atelier Canvas (Borderless & Unified with Horizon) */}
      <div className="relative z-10 bg-gradient-to-b from-background via-[#faf8f4] to-[#f7f5ef] pt-10 pb-2 sm:pt-14 sm:pb-4">
        <Container>
          <div
            className={cn(
              "grid grid-cols-1 gap-7 md:grid-cols-2 md:gap-x-10 md:gap-y-8 lg:gap-8",
              hasShopLinks && hasCorporateLinks
                ? "lg:grid-cols-[1.35fr_0.85fr_0.95fr_1.25fr_1.1fr]"
                : hasShopLinks || hasCorporateLinks
                  ? "lg:grid-cols-[1.35fr_0.95fr_1.25fr_1.1fr]"
                  : "lg:grid-cols-[1.45fr_1.25fr_1.1fr]"
            )}
          >
            {/* Brand Identity & Social Navigation */}
            <div className="space-y-4 md:col-span-2 md:flex md:items-center md:justify-between md:gap-8 md:space-y-0 lg:col-span-1 lg:block lg:space-y-4">
              <div className="space-y-3">
                <BrandLogo size="lg" href={homeHref} />
                <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                  {siteConfig.description}
                </p>
              </div>

              <nav
                aria-label="Japaika social media"
                className="flex flex-wrap items-center gap-1.5"
              >
                {siteConfig.socialLinks.map((social) => {
                  const icon = (
                    <Image
                      src={social.iconSrc}
                      alt=""
                      aria-hidden="true"
                      width={20}
                      height={20}
                      unoptimized
                      loading="eager"
                      className="size-5 object-contain"
                    />
                  );

                  const className =
                    "inline-flex size-10 items-center justify-center rounded-full transition-transform duration-200 hover:-translate-y-0.5 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40";

                  if (social.href) {
                    return (
                      <a
                        key={social.id}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={social.ariaLabel}
                        title={social.name}
                        className={className}
                      >
                        {icon}
                      </a>
                    );
                  }

                  return (
                    <Link
                      key={social.id}
                      href={comingSoonPath(social.id)}
                      aria-label={social.ariaLabel}
                      title={social.name}
                      className={className}
                    >
                      {icon}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {/* Shop Column (Dynamic Categories) */}
            {hasShopLinks ? (
              <FooterNavGroup
                title="Shop"
                ariaLabel="Footer shop navigation"
                links={shopLinks}
              />
            ) : null}

            {/* Corporate Column (Dynamic Published Legal Pages) */}
            {hasCorporateLinks ? (
              <FooterNavGroup
                title="Corporate"
                ariaLabel="Footer corporate policies"
                links={corporateLinks}
              />
            ) : null}

            {/* Contact Us Column */}
            <div className="space-y-3">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Contact Us
              </h2>
              <div className="space-y-2.5 text-sm text-muted-foreground">
                <div className="flex flex-wrap items-center gap-1.5">
                  <a
                    href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent("Japaika Store Inquiry")}`}
                    className="inline-flex min-h-8 items-center gap-2 font-medium text-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  >
                    <Mail
                      aria-hidden="true"
                      className="size-4 shrink-0 text-accent"
                    />
                    <span>{siteConfig.supportEmail}</span>
                  </a>
                  <CopyEmailButton email={siteConfig.supportEmail} />
                </div>

                <div>
                  {isWhatsappExternal ? (
                    <a
                      href={whatsappTargetHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={contactLinkClassName}
                    >
                      {whatsappContent}
                    </a>
                  ) : (
                    <Link
                      href={whatsappTargetHref}
                      className={contactLinkClassName}
                    >
                      {whatsappContent}
                    </Link>
                  )}
                </div>

                <div>
                  <Link
                    href={localizePath("/faq", country)}
                    className={contactLinkClassName}
                  >
                    <HelpCircle
                      aria-hidden="true"
                      className="size-[18px] shrink-0 text-accent"
                    />
                    <span>FAQs</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Download App Column */}
            <div className="space-y-3">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Download App
              </h2>
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-2.5 sm:flex-col sm:items-start">
                  {siteConfig.appDownloadLinks.map((item) => {
                    const badgeBody = (
                      <>
                        <Image
                          src={item.iconSrc}
                          alt=""
                          aria-hidden="true"
                          width={20}
                          height={20}
                          unoptimized
                          loading="eager"
                          className="size-5 shrink-0 object-contain"
                        />
                        <span className="flex flex-col text-left">
                          <span className="text-[10px] leading-none tracking-wide text-primary-foreground/75">
                            {item.eyebrow}
                          </span>
                          <span className="mt-0.5 text-xs font-semibold leading-none text-primary-foreground">
                            {item.label}
                          </span>
                        </span>
                      </>
                    );

                    const badgeClassName =
                      "inline-flex min-h-11 min-w-[158px] items-center gap-2.5 rounded-xl bg-primary px-3.5 py-2 text-primary-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/92 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40";

                    if (item.href) {
                      return (
                        <a
                          key={item.id}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${item.eyebrow} ${item.label}`}
                          className={badgeClassName}
                        >
                          {badgeBody}
                        </a>
                      );
                    }

                    return (
                      <Link
                        key={item.id}
                        href={comingSoonPath(item.id)}
                        aria-label={`${item.eyebrow} ${item.label}`}
                        className={badgeClassName}
                      >
                        {badgeBody}
                      </Link>
                    );
                  })}
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  Curated sacred collections, order tracking, and updates on iOS
                  &amp; Android.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </div>

      {/* Seamless Panoramic Backdrop Horizon (Ends Cleanly at Image Base) */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative -mt-4 overflow-hidden bg-[#f7f5ef] sm:-mt-8"
      >
        <div className="relative mx-auto aspect-[16/6.5] max-h-[360px] w-full max-w-[1600px] sm:aspect-[1600/585]">
          <Image
            src={siteConfig.brandAssets.footerBg}
            alt=""
            fill
            unoptimized
            loading="eager"
            sizes="(max-width: 1600px) 100vw, 1600px"
            className="object-cover object-bottom"
          />
          {/* Top atmospheric dissolve seamlessly connecting upper typography and illustration */}
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#f7f5ef] via-[#f7f5ef]/75 to-transparent sm:h-24" />
          {/* Lateral feathered edges for ultra-wide viewports (>1600px) */}
          <div className="absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-[#f7f5ef] to-transparent xl:block" />
          <div className="absolute inset-y-0 right-0 hidden w-24 bg-gradient-to-l from-[#f7f5ef] to-transparent xl:block" />
        </div>
      </div>
    </footer>
  );
}

export function FooterSkeleton() {
  return (
    <footer
      aria-busy="true"
      aria-label="Loading storefront footer"
      className="bg-[#f7f5ef]"
    >
      <Container className="py-12 lg:py-16">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-5">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </Container>
    </footer>
  );
}
