import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getStorefrontFaqs } from "@/lib/api/server-faq";
import { prepareFaqAnswerHtml } from "@/lib/faq";
import { localizePath, type MarketCountry } from "@/lib/market";
import { Container } from "@/components/ui/container";
import { FaqAccordionList } from "@/components/faq/faq-accordion-list";

/**
 * Lightweight server-rendered homepage FAQ preview (`GET /api/v1/faqs?limit=5`).
 * Hides cleanly on empty state or API failure with zero React Query/Axios/motion overhead.
 */
export async function HomeFaqSection({ country }: { country: MarketCountry }) {
  const { items, isUnavailable } = await getStorefrontFaqs({ limit: 5 });

  if (isUnavailable || items.length === 0) {
    return null;
  }

  return (
    <section
      id="faq"
      aria-labelledby="home-faq-heading"
      className="border-t border-border/60 bg-background py-14 lg:py-20"
    >
      <Container>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-3 lg:col-span-4 lg:sticky lg:top-[calc(var(--site-header-height)+1.25rem)] lg:self-start">
            <h2
              id="home-faq-heading"
              className="font-editorial text-[2rem] leading-[1.08] tracking-[-0.015em] text-foreground sm:text-[2.4rem]"
            >
              Common Questions
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Answers on product details, regional pricing, and care.
            </p>
            <div className="pt-2">
              <Link
                href={localizePath("/faq", country)}
                className="group inline-flex min-h-10 items-center gap-2 border-b border-accent/55 pb-0.5 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <span>View All FAQs</span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 text-accent transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8">
            <FaqAccordionList
              items={items.map((item) => ({
                ...item,
                answer: prepareFaqAnswerHtml(item.answer),
              }))}
              allowMultiple={false}
              defaultOpenFirst={true}
              showCategoryBadge={false}
              preSanitized
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
