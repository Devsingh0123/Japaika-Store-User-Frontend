"use client";

import { useMemo } from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/lib/site";
import {
  formatShippingDimensions,
  parseProductDescriptionBlocks,
  type DescriptionTextRun,
} from "@/lib/product-detail";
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

type DetailSectionKey = "overview" | "specifications" | "guidance" | "certificate";

interface DetailSection {
  key: DetailSectionKey;
  label: string;
}

function TextRuns({ runs }: { runs: DescriptionTextRun[] }) {
  return (
    <>
      {runs.map((run, index) =>
        run.bold ? (
          <strong key={index} className="font-semibold text-foreground">
            {run.text}
          </strong>
        ) : (
          <span key={index}>{run.text}</span>
        )
      )}
    </>
  );
}

export function ProductDetailsSections({ product }: ProductDetailsSectionsProps) {
  const descriptionBlocks = useMemo(
    () => parseProductDescriptionBlocks(product.description),
    [product.description]
  );
  const shippingSummary = useMemo(
    () => formatShippingDimensions(product.shipping),
    [product.shipping]
  );

  const hasOverview = descriptionBlocks.length > 0;
  const hasSpecs =
    product.specifications.length > 0 ||
    Boolean(product.tax.hsnCode) ||
    Boolean(
      shippingSummary.weightLabel ||
        shippingSummary.dimensionsLabel ||
        shippingSummary.notes
    );
  const hasGuidance = Boolean(
    product.traditionalSignificance?.trim() ||
      product.wearingInstructions?.trim() ||
      product.careInstructions?.trim()
  );
  const hasCertificate = Boolean(product.certificate);

  const sections = useMemo<DetailSection[]>(() => {
    const result: DetailSection[] = [];
    if (hasOverview) {
      result.push({ key: "overview", label: "Overview" });
    }
    if (hasSpecs) {
      result.push({ key: "specifications", label: "Specifications & Packaging" });
    }
    if (hasGuidance) {
      result.push({ key: "guidance", label: "Spiritual & Care" });
    }
    if (hasCertificate) {
      result.push({ key: "certificate", label: "Authenticity Certificate" });
    }
    return result;
  }, [hasOverview, hasSpecs, hasGuidance, hasCertificate]);

  if (sections.length === 0) {
    return null;
  }

  const defaultOpenKeys = sections.map((section) => section.key);

  const renderSectionContent = (key: DetailSectionKey) => {
    switch (key) {
      case "overview":
        return (
          <div className="space-y-2.5 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            {descriptionBlocks.map((block, index) => {
              if (block.type === "heading") {
                return (
                  <h3
                    key={index}
                    className="font-editorial pt-2 text-lg tracking-tight text-foreground first:pt-0 sm:text-xl"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === "list") {
                return (
                  <ul key={index} className="space-y-2 pl-0.5">
                    {block.items.map((itemRuns, itemIdx) => (
                      <li key={itemIdx} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
                        />
                        <span>
                          <TextRuns runs={itemRuns} />
                        </span>
                      </li>
                    ))}
                  </ul>
                );
              }
              return (
                <p key={index}>
                  <TextRuns runs={block.runs} />
                </p>
              );
            })}
          </div>
        );

      case "specifications": {
        const rows: { label: string; value: string }[] = [
          ...product.specifications.map((s) => ({
            label: s.key,
            value: s.value,
          })),
        ];

        if (product.tax.hsnCode) {
          rows.push({ label: "HSN Code", value: product.tax.hsnCode });
        }
        if (shippingSummary.weightLabel) {
          rows.push({
            label: "Package Weight",
            value: shippingSummary.weightLabel,
          });
        }
        if (shippingSummary.dimensionsLabel) {
          rows.push({
            label: "Package Dimensions",
            value: shippingSummary.dimensionsLabel,
          });
        }
        if (shippingSummary.notes) {
          rows.push({
            label: "Dispatch Packaging",
            value: shippingSummary.notes,
          });
        }

        return (
          <div className="overflow-hidden rounded-xl border border-border/85 bg-card">
            <dl className="divide-y divide-border/75">
              {rows.map((row, idx) => (
                <div
                  key={`${row.label}-${idx}`}
                  className={cn(
                    "grid grid-cols-1 gap-0.5 px-4 py-2.5 sm:grid-cols-12 sm:gap-4",
                    idx % 2 === 1 && "bg-surface-subtle/40"
                  )}
                >
                  <dt className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase sm:col-span-5 sm:py-0.5">
                    {row.label}
                  </dt>
                  <dd className="text-sm font-medium text-foreground tabular-nums sm:col-span-7">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        );
      }

      case "guidance":
        return (
          <div className="space-y-3.5">
            {product.traditionalSignificance?.trim() ? (
              <div className="border-l-2 border-accent/65 py-0.5 pl-4">
                <h3 className="font-editorial text-base tracking-tight text-foreground sm:text-lg">
                  Traditional Significance
                </h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {product.traditionalSignificance.trim()}
                </p>
              </div>
            ) : null}

            {product.wearingInstructions?.trim() ? (
              <div className="border-l-2 border-accent/65 py-0.5 pl-4">
                <h3 className="font-editorial text-base tracking-tight text-foreground sm:text-lg">
                  Wearing &amp; Ritual Practice
                </h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {product.wearingInstructions.trim()}
                </p>
              </div>
            ) : null}

            {product.careInstructions?.trim() ? (
              <div className="border-l-2 border-accent/65 py-0.5 pl-4">
                <h3 className="font-editorial text-base tracking-tight text-foreground sm:text-lg">
                  Care &amp; Handling
                </h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {product.careInstructions.trim()}
                </p>
              </div>
            ) : null}
          </div>
        );

      case "certificate":
        return product.certificate ? (
          <ProductCertificateTrigger
            certificate={product.certificate}
            productName={product.name}
          />
        ) : null;
    }
  };

  return (
    <div className="space-y-3.5">
      <Accordion
        multiple
        defaultValue={defaultOpenKeys}
        className="divide-y divide-border/80 border-y border-border/80"
      >
        {sections.map((section) => (
          <AccordionItem
            key={section.key}
            value={section.key}
            className="border-0"
          >
            <AccordionTrigger className="min-h-11 items-center py-3 font-editorial text-lg font-medium tracking-tight text-foreground hover:text-accent hover:no-underline sm:text-xl">
              {section.label}
            </AccordionTrigger>
            <AccordionContent className="pt-0 pb-4">
              {renderSectionContent(section.key)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      {/* BR-09 Ethical Claims Note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-surface-subtle/45 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
        <p>{siteConfig.ethicalDisclaimer}</p>
      </div>
    </div>
  );
}
