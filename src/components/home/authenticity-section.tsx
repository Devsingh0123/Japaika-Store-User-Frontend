import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileCheck2, Scale, ShieldCheck } from "lucide-react";
import { siteConfig } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { MotionReveal } from "@/components/home/motion-reveal";

const verificationChecklist = [
  {
    icon: FileCheck2,
    title: "Independent Lab Documentation",
    detail:
      "Viewable gemological certification details accompany certified natural stones and Rudraksha.",
  },
  {
    icon: Scale,
    title: "Exact Origin, Weight & Specifications",
    detail:
      "Clear ratti/carat measurements, material specs, and honest disclosure of natural variations.",
  },
  {
    icon: CheckCircle2,
    title: "Ethical, Non-Misleading Guidance",
    detail:
      "Traditional significance and wearing care shared respectfully without exaggerated claims.",
  },
] as const;

export function AuthenticitySection() {
  return (
    <section
      aria-labelledby="authenticity-heading"
      className="relative overflow-hidden bg-primary text-primary-foreground"
    >
      {/* Subtle architectural emblem watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/2 hidden -translate-y-1/2 opacity-[0.08] lg:block"
      >
        <Image
          src={siteConfig.brandAssets.emblem}
          alt=""
          width={420}
          height={420}
          className="size-[420px] object-contain"
        />
      </div>

      <Container className="relative py-16 lg:py-24">
        <MotionReveal className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left Narrative */}
          <div className="space-y-5 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-[#E5B87B]">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              <span>The Japaika Standard</span>
            </div>

            <h2
              id="authenticity-heading"
              className="font-heading text-3xl font-semibold leading-tight text-primary-foreground sm:text-4xl lg:text-[2.75rem]"
            >
              Crafted for trust, documented with clarity.
            </h2>

            <p className="max-w-xl text-sm leading-relaxed text-primary-foreground/80 sm:text-base">
              Choosing a natural gemstone or Rudraksha is a personal decision
              built on confidence. Every piece on Japaika is presented with
              verifiable origin notes, honest photography, and transparent
              pricing—never pressure tactics or unrealistic promises.
            </p>

            <div className="pt-2">
              <Link
                href="/authenticity"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-[#E5B87B] px-6 text-sm font-semibold text-primary transition-colors hover:bg-[#ecc690] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#E5B87B]/50"
              >
                <span>Explore Our Verification Process</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>

          {/* Right Structured Checklist */}
          <div className="space-y-4 lg:col-span-6">
            {verificationChecklist.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-4 rounded-xl border border-white/12 bg-white/[0.04] p-5"
                >
                  <div
                    aria-hidden="true"
                    className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-[#E5B87B]/30 bg-[#E5B87B]/10 text-[#E5B87B]"
                  >
                    <Icon className="size-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-sans text-sm font-semibold text-primary-foreground sm:text-base">
                      {item.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-primary-foreground/75 sm:text-sm">
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </MotionReveal>
      </Container>
    </section>
  );
}
