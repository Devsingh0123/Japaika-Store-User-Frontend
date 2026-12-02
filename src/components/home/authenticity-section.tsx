import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  DEFAULT_COUNTRY,
  getMarketPricingCopy,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { siteConfig } from "@/lib/site";
import { Container } from "@/components/ui/container";

export function AuthenticitySection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const pricingCopy = getMarketPricingCopy(country);
  const standardLedger = [
    {
      step: "01",
      title: "Clear Product Details",
      detail:
        "Key specifications, materials, and any accompanying product documentation are displayed directly on each listing.",
    },
    {
      step: "02",
      title: pricingCopy.standardTitle,
      detail: pricingCopy.standardDetail,
    },
    {
      step: "03",
      title: "Ethical, Respectful Guidance",
      detail:
        "Traditional significance and care notes are shared for cultural context without medical, financial, or guaranteed outcome claims.",
    },
  ] as const;

  const conciergeHref =
    siteConfig.whatsappHref ??
    `mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent("Atelier Guidance Request")}`;
  const isWhatsappExternal = Boolean(siteConfig.whatsappHref);

  return (
    <section
      id="japaika-standard"
      aria-labelledby="authenticity-heading"
      className="scroll-mt-20 relative overflow-hidden bg-primary text-primary-foreground"
    >
      {/* Subtle Emblem Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/2 hidden -translate-y-1/2 opacity-[0.06] lg:block"
      >
        <Image
          src={siteConfig.brandAssets.emblem}
          alt=""
          width={420}
          height={420}
          loading="lazy"
          className="size-[420px] object-contain"
        />
      </div>

      <Container className="relative py-16 lg:py-22">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-16">
          {/* Left Editorial Manifesto */}
          <div className="space-y-5 lg:col-span-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-gold/80">
              THE JAPAIKA STANDARD
            </p>

            <h2
              id="authenticity-heading"
              className="font-editorial text-3xl leading-[1.08] tracking-[-0.015em] text-primary-foreground sm:text-4xl lg:text-[2.95rem]"
            >
              Curated with care, presented with clarity.
            </h2>

            <p className="max-w-md text-sm leading-relaxed text-primary-foreground/78 sm:text-base">
              Every gemstone, Rudraksha, and sacred piece is presented with
              clear photography, {pricingCopy.standardManifestoPhrase}, and
              respectful cultural context.
            </p>

            <div className="flex flex-wrap items-center gap-6 pt-2">
              <Link
                href={localizePath("/products", country)}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-gold px-6 text-[13px] font-semibold text-primary transition-colors hover:bg-gold-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/50"
              >
                <span>Explore Collection</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>

              <a
                href={conciergeHref}
                target={isWhatsappExternal ? "_blank" : undefined}
                rel={isWhatsappExternal ? "noopener noreferrer" : undefined}
                className="text-[13px] font-medium text-primary-foreground/80 underline-offset-4 transition-colors hover:text-gold hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/50"
              >
                Contact Atelier
              </a>
            </div>
          </div>

          {/* Right Hairline-Divided Numbered Standard Ledger */}
          <div className="lg:col-span-7">
            <ul className="divide-y divide-white/12 border-y border-white/12">
              {standardLedger.map((entry) => (
                <li
                  key={entry.step}
                  className="flex items-start gap-5 py-5 sm:gap-7 sm:py-6"
                >
                  <span
                    aria-hidden="true"
                    className="font-editorial shrink-0 text-3xl leading-none text-gold/85 tabular-nums sm:text-4xl"
                  >
                    {entry.step}
                  </span>
                  <div className="space-y-1">
                    <h3 className="font-sans text-base font-semibold leading-snug text-primary-foreground sm:text-lg">
                      {entry.title}
                    </h3>
                    <p className="max-w-xl text-sm leading-relaxed text-primary-foreground/72">
                      {entry.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
