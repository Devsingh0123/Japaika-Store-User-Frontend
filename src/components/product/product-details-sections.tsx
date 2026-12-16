"use client";

import { useMemo } from "react";
import { Info } from "lucide-react";
import { prepareProductSectionHtml } from "@/lib/product-detail";
import { stripHtmlToPlainText } from "@/lib/rich-text";
import { siteConfig } from "@/lib/site";
import type { ProductDetail } from "@/types/catalog";
import { ProductCertificateTrigger } from "@/components/product/product-certificate-preview";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export interface ProductDetailsSectionsProps {
  product: ProductDetail;
}

interface PreparedSection {
  id: string;
  heading: string;
  safeHtml: string;
}

export function ProductDetailsSections({
  product,
}: ProductDetailsSectionsProps) {
  const visibleSections = useMemo<PreparedSection[]>(() => {
    const rawSections = Array.isArray(product.sections) ? product.sections : [];
    const prepared: PreparedSection[] = [];

    for (const section of rawSections) {
      const heading = section.heading?.trim() ?? "";
      if (!heading) {
        continue;
      }
      const safeHtml = prepareProductSectionHtml(section.content);
      if (!safeHtml || !stripHtmlToPlainText(safeHtml)) {
        continue;
      }
      prepared.push({
        id: section.id,
        heading,
        safeHtml,
      });
    }

    return prepared;
  }, [product.sections]);

  const hasCertificate = Boolean(product.certificate);

  if (visibleSections.length === 0 && !hasCertificate) {
    return null;
  }

  // Keep only the first dynamic section expanded by default.
  const defaultOpenKeys = visibleSections[0] ? [visibleSections[0].id] : [];

  return (
    <div className="space-y-3.5">
      <Accordion
        multiple
        defaultValue={defaultOpenKeys}
        className="divide-y divide-border/80 border-y border-border/80"
      >
        {visibleSections.map((section) => (
          <AccordionItem
            key={section.id}
            value={section.id}
            className="border-0"
          >
            <AccordionTrigger className="min-h-11 items-center py-3 font-editorial text-lg font-medium tracking-tight text-foreground hover:text-accent hover:no-underline sm:text-xl">
              {section.heading}
            </AccordionTrigger>
            <AccordionContent className="pt-0 pb-4">
              <div
                className="editorial-rich-text"
                dangerouslySetInnerHTML={{ __html: section.safeHtml }}
              />
            </AccordionContent>
          </AccordionItem>
        ))}

        {hasCertificate && product.certificate ? (
          <AccordionItem value="certificate" className="border-0">
            <AccordionTrigger className="min-h-11 items-center py-3 font-editorial text-lg font-medium tracking-tight text-foreground hover:text-accent hover:no-underline sm:text-xl">
              Authenticity Certificate
            </AccordionTrigger>
            <AccordionContent className="pt-0 pb-4">
              <ProductCertificateTrigger
                certificate={product.certificate}
                productName={product.name}
              />
            </AccordionContent>
          </AccordionItem>
        ) : null}
      </Accordion>

      {/* BR-09 Ethical Claims Note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-surface-subtle/45 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
        <p>{siteConfig.ethicalDisclaimer}</p>
      </div>
    </div>
  );
}
