import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Gem,
  Scale,
} from "lucide-react";
import {
  DEFAULT_COUNTRY,
  getMarketPricingCopy,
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
      icon: FileText,
      title: "Clear Product Details",
      detail:
        "Key specifications, materials, and any accompanying product documentation are displayed directly on each listing.",
    },
    {
      icon: Scale,
      title: pricingCopy.standardTitle,
      detail: pricingCopy.standardDetail,
    },
    {
      icon: CheckCircle2,
      title: "Ethical, Respectful Guidance",
      detail:
        "Traditional significance and care notes are shared for cultural context without medical, financial, or guaranteed outcome claims.",
    },
  ] as const;
  return (
    <section
      id="japaika-standard"
      aria-labelledby="authenticity-heading"
      className="scroll-mt-20 relative overflow-hidden bg-primary text-primary-foreground"
    >
      {/* Architectural Emblem Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/2 hidden -translate-y-1/2 opacity-[0.07] lg:block"
      >
        <Image
          src={siteConfig.brandAssets.emblem}
          alt=""
          width={440}
          height={440}
          loading="lazy"
          className="size-[440px] object-contain"
        />
      </div>

      <Container className="relative py-16 lg:py-24">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
          {/* Left Editorial Manifesto */}
          <div className="space-y-5 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-gold">
              <Gem aria-hidden="true" className="size-3.5" />
              <span>The Japaika Standard</span>
            </div>

            <h2
              id="authenticity-heading"
              className="font-heading text-3xl font-normal leading-[1.08] text-primary-foreground sm:text-4xl lg:text-[2.85rem]"
            >
              Curated with care, presented with clarity.
            </h2>

            <p className="max-w-lg text-sm leading-relaxed text-primary-foreground/80 sm:text-base">
              Choosing a gemstone, Rudraksha, or sacred piece should be clear
              and unhurried. Japaika presents every listing with product details,
              clear photography, {pricingCopy.standardManifestoPhrase}, and
              respectful cultural context—never exaggerated promises.
            </p>

            <div className="pt-2">
              <Link
                href="#collections"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-gold px-6 text-sm font-semibold text-primary transition-colors hover:bg-gold-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold/50"
              >
                <span>Explore Our Collections</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>

          {/* Right Hairline-Divided Standard Ledger */}
          <div className="lg:col-span-7">
            <ul className="divide-y divide-white/15 border-y border-white/15">
              {standardLedger.map((entry) => {
                const Icon = entry.icon;
                return (
                  <li
                    key={entry.title}
                    className="flex items-start gap-4 py-6 sm:gap-5 sm:py-7"
                  >
                    <div
                      aria-hidden="true"
                      className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-white/[0.04] text-gold"
                    >
                      <Icon className="size-4.5" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="font-heading text-xl font-medium text-primary-foreground sm:text-2xl">
                        {entry.title}
                      </h3>
                      <p className="max-w-xl text-sm leading-relaxed text-primary-foreground/75">
                        {entry.detail}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
