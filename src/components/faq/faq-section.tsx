"use client";

import { useEffect, useId, useState } from "react";
import { motion } from "motion/react";
import { HelpCircle, Mail, RefreshCw, Search, X } from "lucide-react";
import { useFaqsQuery } from "@/hooks/use-faqs";
import { buildFaqPageJsonLd } from "@/lib/faq";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { FaqsListData, FaqsQueryParams } from "@/types/faq";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";
import { FaqAccordionList } from "@/components/faq/faq-accordion-list";

export interface FaqSectionProps {
  limit?: number;
  initialData?: FaqsListData;
  className?: string;
}

export function FaqSectionSkeleton({
  count = 6,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <section
      aria-busy="true"
      aria-label="Loading frequently asked questions"
      className={cn("py-10 sm:py-14 lg:py-16", className)}
    >
      <Container className="max-w-3xl">
        <div className="space-y-8">
          <div className="flex flex-col items-center space-y-3 text-center">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-72 max-w-full" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-2">
              <Skeleton className="h-9 w-16 rounded-full" />
              <Skeleton className="h-9 w-28 rounded-full" />
              <Skeleton className="h-9 w-24 rounded-full" />
            </div>

            <div className="space-y-3 rounded-2xl border border-border/80 bg-card p-6">
              {Array.from({ length: count }).map((_, index) => (
                <div
                  key={index}
                  className="border-b border-border/60 py-3 last:border-b-0"
                >
                  <Skeleton className="h-5 w-4/5" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

/**
 * Interactive FAQ browser for the dedicated `/[country]/faq` page with
 * category filtering, debounced search, JSON-LD schema, and retry state.
 */
export function FaqSection({
  limit = 50,
  initialData,
  className,
}: FaqSectionProps) {
  const headingId = useId();
  const pillGroupId = useId();
  const searchInputId = useId();

  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const queryParams: FaqsQueryParams = {
    ...(selectedCategory ? { category: selectedCategory } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    limit,
  };

  const isAtInitialState = selectedCategory === null && debouncedSearch === "";

  const { data, isLoading, isPlaceholderData, isError, refetch } = useFaqsQuery(
    queryParams,
    {
      initialData: isAtInitialState ? initialData : undefined,
    }
  );

  const items = data?.items ?? [];
  const categories = data?.categories ?? initialData?.categories ?? [];
  const hasActiveFilter = Boolean(selectedCategory) || Boolean(debouncedSearch);

  if (isLoading && !data) {
    return <FaqSectionSkeleton className={className} />;
  }

  const jsonLd = buildFaqPageJsonLd(items);

  const resetFilters = () => {
    setSelectedCategory(null);
    setSearchInput("");
    setDebouncedSearch("");
  };

  const tabEntries: Array<{ value: string | null; label: string }> = [
    { value: null, label: "All" },
    ...categories.map((entry) => ({ value: entry, label: entry })),
  ];

  return (
    <section
      aria-labelledby={headingId}
      className={cn("py-10 sm:py-14 lg:py-16", className)}
    >
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}

      <Container className="max-w-3xl">
        <div className="space-y-8">
          <div className="space-y-3 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              Help &amp; Guidance
            </p>
            <h1
              id={headingId}
              className="font-editorial text-3xl leading-[1.08] text-foreground sm:text-4xl lg:text-[2.75rem]"
            >
              Frequently Asked Questions
            </h1>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Browse answers about authenticity, gemstone &amp; Rudraksha care,
              regional pricing, ordering, and shipping.
            </p>
          </div>

          <div className="space-y-5">
            <div className="space-y-4">
              <div className="relative mx-auto w-full max-w-md">
                <label htmlFor={searchInputId} className="sr-only">
                  Search frequently asked questions
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id={searchInputId}
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search questions or keywords..."
                  className="bg-card pl-10 pr-10"
                />
                {searchInput ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setDebouncedSearch("");
                    }}
                    aria-label="Clear FAQ search"
                    className="absolute top-1/2 right-2.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                ) : null}
              </div>

              {categories.length > 0 ? (
                <div
                  role="group"
                  aria-label="Filter FAQs by category"
                  className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible sm:pb-0"
                >
                  {tabEntries.map((tab) => {
                    const isActive = selectedCategory === tab.value;

                    return (
                      <button
                        key={tab.label}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setSelectedCategory(tab.value)}
                        className={cn(
                          "relative inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center rounded-full px-4 py-1.5 text-xs font-medium transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/35 sm:text-sm",
                          isActive
                            ? "text-primary-foreground"
                            : "border border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                        )}
                      >
                        {isActive ? (
                          <motion.span
                            layoutId={`${pillGroupId}-active-category`}
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 34,
                            }}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-full bg-primary shadow-xs"
                          />
                        ) : null}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            {isError && items.length === 0 ? (
              <StatusBanner
                variant="warning"
                title="Unable to load FAQs right now"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span>
                    Please try refreshing in a moment, or reach us at{" "}
                    {siteConfig.supportEmail}.
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void refetch()}
                  >
                    <RefreshCw aria-hidden="true" className="size-3.5" />
                    <span>Retry</span>
                  </Button>
                </div>
              </StatusBanner>
            ) : items.length === 0 ? (
              <EmptyState
                icon={<HelpCircle aria-hidden="true" className="size-6" />}
                title={
                  hasActiveFilter
                    ? "No matching FAQs found"
                    : "No FAQs published yet"
                }
                description={
                  hasActiveFilter
                    ? "Try choosing a different category or clearing your search keywords."
                    : "Helpful answers about Japaika products and orders will appear here soon."
                }
                action={
                  hasActiveFilter ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={resetFilters}
                    >
                      Reset filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div
                className={cn(
                  "transition-opacity duration-200",
                  isPlaceholderData && "opacity-65"
                )}
              >
                <FaqAccordionList
                  items={items}
                  allowMultiple={false}
                  defaultOpenFirst={true}
                  showCategoryBadge={
                    selectedCategory === null && categories.length > 0
                  }
                />
              </div>
            )}

            <p className="text-center text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Need personal guidance? Write to{" "}
              <a
                href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent("Japaika Store Question")}`}
                className="inline-flex items-center gap-1 font-medium text-accent underline underline-offset-4 hover:text-accent/80"
              >
                <Mail aria-hidden="true" className="size-3.5 shrink-0" />
                <span>{siteConfig.supportEmail}</span>
              </a>
            </p>
          </div>
        </div>
      </Container>
    </section>
  );
}
