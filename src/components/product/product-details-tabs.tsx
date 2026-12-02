"use client";

import { useMemo, useState, type KeyboardEvent } from "react";
import { ChevronDown, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/lib/site";
import {
  formatShippingDimensions,
  parseProductDescriptionBlocks,
  type DescriptionTextRun,
} from "@/lib/product-detail";
import type { ProductDetail } from "@/types/catalog";
import { ProductCertificateTrigger } from "@/components/product/product-certificate-preview";

export interface ProductDetailsTabsProps {
  product: ProductDetail;
  activeSku?: string | null;
}

type TabKey = "overview" | "specifications" | "guidance" | "certificate";

interface DetailTab {
  key: TabKey;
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

export function ProductDetailsTabs({
  product,
  activeSku,
}: ProductDetailsTabsProps) {
  const descriptionBlocks = useMemo(
    () => parseProductDescriptionBlocks(product.description),
    [product.description]
  );
  const shippingSummary = useMemo(
    () => formatShippingDimensions(product.shipping),
    [product.shipping]
  );

  const hasOverview = descriptionBlocks.length > 0;
  const hasGuidance = Boolean(
    product.traditionalSignificance?.trim() ||
      product.wearingInstructions?.trim() ||
      product.careInstructions?.trim()
  );
  const hasSpecs =
    product.specifications.length > 0 ||
    Boolean(activeSku) ||
    Boolean(product.tax.hsnCode) ||
    Boolean(
      shippingSummary.weightLabel ||
        shippingSummary.dimensionsLabel ||
        shippingSummary.notes
    );
  const hasCertificate = Boolean(product.certificate);

  const tabs = useMemo<DetailTab[]>(() => {
    const result: DetailTab[] = [];
    if (hasOverview) {
      result.push({ key: "overview", label: "Overview" });
    }
    if (hasSpecs) {
      result.push({ key: "specifications", label: "Specifications" });
    }
    if (hasGuidance) {
      result.push({ key: "guidance", label: "Spiritual & Care" });
    }
    if (hasCertificate) {
      result.push({ key: "certificate", label: "Certificate" });
    }
    return result;
  }, [hasOverview, hasSpecs, hasGuidance, hasCertificate]);

  const [selectedTab, setSelectedTab] = useState<TabKey>(
    tabs[0]?.key ?? "overview"
  );

  if (tabs.length === 0) {
    return null;
  }

  const activeTab = tabs.some((t) => t.key === selectedTab)
    ? selectedTab
    : tabs[0].key;

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (tabs.length <= 1) {
      return;
    }

    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetTab = tabs[nextIndex];
      setSelectedTab(targetTab.key);
      const buttonEl = document.getElementById(`pdp-tab-${targetTab.key}`);
      buttonEl?.focus();
    }
  };

  const renderSectionContent = (key: TabKey) => {
    switch (key) {
      case "overview":
        return (
          <div className="max-w-3xl space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {descriptionBlocks.map((block, index) => {
              if (block.type === "heading") {
                return (
                  <h3
                    key={index}
                    className="pt-2 text-lg font-semibold tracking-tight text-foreground first:pt-0 sm:text-xl"
                  >
                    {block.text}
                  </h3>
                );
              }
              if (block.type === "list") {
                return (
                  <ul key={index} className="space-y-2 pl-1">
                    {block.items.map((itemRuns, itemIdx) => (
                      <li key={itemIdx} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent"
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

        if (activeSku) {
          rows.push({ label: "SKU", value: activeSku });
        }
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
          <div className="max-w-3xl overflow-hidden rounded-xl border border-border bg-card">
            <dl className="divide-y divide-border/80">
              {rows.map((row, idx) => (
                <div
                  key={`${row.label}-${idx}`}
                  className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-12 sm:gap-4 sm:px-6 sm:py-3.5"
                >
                  <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:col-span-4">
                    {row.label}
                  </dt>
                  <dd className="text-sm font-medium text-foreground sm:col-span-8">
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
          <div className="grid max-w-4xl grid-cols-1 gap-4 sm:gap-6">
            {product.traditionalSignificance?.trim() ? (
              <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
                <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                  Traditional Significance
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {product.traditionalSignificance.trim()}
                </p>
              </div>
            ) : null}

            {product.wearingInstructions?.trim() ? (
              <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
                <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                  Wearing &amp; Ritual Practice
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {product.wearingInstructions.trim()}
                </p>
              </div>
            ) : null}

            {product.careInstructions?.trim() ? (
              <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
                <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                  Care &amp; Handling
                </h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {product.careInstructions.trim()}
                </p>
              </div>
            ) : null}
          </div>
        );

      case "certificate":
        return product.certificate ? (
          <div className="max-w-xl">
            <ProductCertificateTrigger
              certificate={product.certificate}
              productName={product.name}
              variant="card"
            />
          </div>
        ) : null;
    }
  };

  return (
    <div className="space-y-8">
      {/* Desktop ARIA Tabs */}
      <div className="hidden md:block">
        <div
          role="tablist"
          aria-label="Product details"
          className="flex flex-wrap gap-2 border-b border-border"
        >
          {tabs.map((tab, index) => {
            const isSelected = tab.key === activeTab;
            return (
              <button
                key={tab.key}
                id={`pdp-tab-${tab.key}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls={`pdp-panel-${tab.key}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelectedTab(tab.key)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={cn(
                  "relative -mb-px inline-flex min-h-12 items-center border-b-2 px-4 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
                  isSelected
                    ? "border-accent text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {tabs.map((tab) => {
          const isSelected = tab.key === activeTab;
          return (
            <div
              key={tab.key}
              id={`pdp-panel-${tab.key}`}
              role="tabpanel"
              aria-labelledby={`pdp-tab-${tab.key}`}
              hidden={!isSelected}
              className="pt-7"
            >
              {isSelected ? renderSectionContent(tab.key) : null}
            </div>
          );
        })}
      </div>

      {/* Mobile Native Accordions */}
      <div className="divide-y divide-border rounded-2xl border border-border bg-card md:hidden">
        {tabs.map((tab, index) => (
          <details
            key={tab.key}
            open={index === 0}
            className="group px-4 py-1"
          >
            <summary className="flex min-h-12 list-none items-center justify-between gap-3 py-2 text-base font-medium text-foreground [&::-webkit-details-marker]:hidden">
              <span className="text-base font-semibold tracking-tight">{tab.label}</span>
              <ChevronDown
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
              />
            </summary>
            <div className="pb-5 pt-2">{renderSectionContent(tab.key)}</div>
          </details>
        ))}
      </div>

      {/* BR-09 Ethical Claims Note */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border/80 bg-card/80 px-4 py-3.5 text-xs leading-relaxed text-muted-foreground">
        <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
        <p>{siteConfig.ethicalDisclaimer}</p>
      </div>
    </div>
  );
}
