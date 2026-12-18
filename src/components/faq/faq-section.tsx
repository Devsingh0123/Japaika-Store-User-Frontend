"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, HelpCircle, Mail, RefreshCw, Search, X } from "lucide-react";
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
  id?: string;
  headingAs?: "h1" | "h2";
  eyebrow?: string;
  title?: string;
  description?: string;
  category?: string;
  defaultCategory?: string | null;
  showCategoryFilter?: boolean;
  showCategoryBadge?: boolean;
  showSearch?: boolean;
  limit?: number;
  layout?: "centered" | "split";
  variant?: "default" | "compact";
  allowMultiple?: boolean;
  defaultOpenFirst?: boolean;
  hideWhenEmpty?: boolean;
  initialData?: FaqsListData;
  includeJsonLd?: boolean;
  showSupportPrompt?: boolean;
  ctaHref?: string;
  ctaLabel?: string;
  className?: string;
}

export function FaqSectionSkeleton({
  layout = "centered",
  variant = "default",
  count = 4,
  showCategoryFilter = true,
  className,
}: {
  layout?: "centered" | "split";
  variant?: "default" | "compact";
  count?: number;
  showCategoryFilter?: boolean;
  className?: string;
}) {
  const isCompact = variant === "compact";
  const isSplit = layout === "split";

  return (
    <section
      aria-busy="true"
      aria-label="Loading frequently asked questions"
      className={cn(
        isCompact ? "py-10 sm:py-12" : "py-14 sm:py-16 lg:py-20",
        className
      )}
    >
      <Container className={isSplit ? undefined : "max-w-3xl"}>
        <div
          className={
            isSplit
              ? "grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12"
              : "space-y-8"
          }
        >
          <div
            className={cn(
              "space-y-3",
              isSplit ? "lg:col-span-4" : "flex flex-col items-center text-center"
            )}
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-72 max-w-full" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>

          <div
            className={cn(
              "space-y-4",
              isSplit ? "lg:col-span-8" : undefined
            )}
          >
            {showCategoryFilter ? (
              <div
                className={cn(
                  "flex flex-wrap gap-2",
                  !isSplit && "justify-center"
                )}
              >
                <Skeleton className="h-9 w-16 rounded-full" />
                <Skeleton className="h-9 w-28 rounded-full" />
                <Skeleton className="h-9 w-24 rounded-full" />
              </div>
            ) : null}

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
 * Placement-agnostic, dynamic FAQ section supporting API-driven category tabs,
 * optional search, SSR initialData hydration, and flexible centered/split layouts.
 */
export function FaqSection({
  id,
  headingAs = "h2",
  eyebrow = "Questions & Clarity",
  title = "Frequently Asked Questions",
  description = "Find clear answers about gemstones, Rudraksha, regional pricing, ordering, and care.",
  category,
  defaultCategory = null,
  showCategoryFilter = true,
  showCategoryBadge,
  showSearch = false,
  limit = 50,
  layout = "centered",
  variant = "default",
  allowMultiple = false,
  defaultOpenFirst = true,
  hideWhenEmpty = true,
  initialData,
  includeJsonLd = false,
  showSupportPrompt = false,
  ctaHref,
  ctaLabel,
  className,
}: FaqSectionProps) {
  const headingId = useId();
  const pillGroupId = useId();
  const searchInputId = useId();

  const lockedCategory = category?.trim() || null;
  const initialSelectedCategory = lockedCategory ?? defaultCategory ?? null;

  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    initialSelectedCategory
  );
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    if (!showSearch) {
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput, showSearch]);

  const effectiveSearch = showSearch ? debouncedSearch : "";
  const activeCategory = lockedCategory ?? selectedCategory;
  const queryParams: FaqsQueryParams = {
    ...(activeCategory ? { category: activeCategory } : {}),
    ...(effectiveSearch ? { search: effectiveSearch } : {}),
    limit,
  };

  const isAtInitialState =
    activeCategory === initialSelectedCategory && effectiveSearch === "";

  const {
    data,
    isLoading,
    isPlaceholderData,
    isError,
    refetch,
  } = useFaqsQuery(queryParams, {
    initialData: isAtInitialState ? initialData : undefined,
  });

  const items = data?.items ?? [];
  const categories = data?.categories ?? initialData?.categories ?? [];
  const hasActiveFilter =
    Boolean(activeCategory && activeCategory !== lockedCategory) ||
    Boolean(effectiveSearch);
  const shouldRenderCategoryTabs =
    showCategoryFilter && !lockedCategory && categories.length > 0;

  if (isLoading && !data) {
    return (
      <FaqSectionSkeleton
        layout={layout}
        variant={variant}
        showCategoryFilter={showCategoryFilter}
        className={className}
      />
    );
  }

  if (!isError && items.length === 0 && !hasActiveFilter && hideWhenEmpty) {
    return null;
  }

  const isCompact = variant === "compact";
  const isSplit = layout === "split";
  const HeadingTag = headingAs;
  const shouldShowCategoryBadge =
    showCategoryBadge ??
    (!lockedCategory && selectedCategory === null && categories.length > 0);
  const jsonLd = includeJsonLd ? buildFaqPageJsonLd(items) : null;

  const resetFilters = () => {
    setSelectedCategory(lockedCategory ?? null);
    setSearchInput("");
    setDebouncedSearch("");
  };

  const renderCategoryTabs = () => {
    if (!shouldRenderCategoryTabs) {
      return null;
    }

    const tabEntries: Array<{ value: string | null; label: string }> = [
      { value: null, label: "All" },
      ...categories.map((entry) => ({ value: entry, label: entry })),
    ];

    return (
      <div
        role="group"
        aria-label="Filter FAQs by category"
        className={cn(
          "no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0",
          !isSplit && "sm:justify-center"
        )}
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
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-primary shadow-xs"
                />
              ) : null}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const renderSearchBar = () => {
    if (!showSearch) {
      return null;
    }

    return (
      <div
        className={cn(
          "relative",
          isSplit ? "max-w-md" : "mx-auto w-full max-w-md"
        )}
      >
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
    );
  };

  const renderCta = () => {
    if (!ctaHref || !ctaLabel) {
      return null;
    }

    return (
      <div className={cn(!isSplit && "flex justify-center pt-1")}>
        <Link
          href={ctaHref}
          className="group inline-flex min-h-10 items-center gap-2 border-b border-accent/55 pb-0.5 text-sm font-medium text-foreground transition-colors hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <span>{ctaLabel}</span>
          <ArrowRight
            aria-hidden="true"
            className="size-4 text-accent transition-transform duration-200 group-hover:translate-x-0.5"
          />
        </Link>
      </div>
    );
  };

  const renderSupportNote = () => {
    if (!showSupportPrompt) {
      return null;
    }

    return (
      <p
        className={cn(
          "text-xs leading-relaxed text-muted-foreground sm:text-sm",
          !isSplit && "text-center"
        )}
      >
        Need personal guidance? Write to{" "}
        <a
          href={`mailto:${siteConfig.supportEmail}?subject=${encodeURIComponent("Japaika Store Question")}`}
          className="inline-flex items-center gap-1 font-medium text-accent underline underline-offset-4 hover:text-accent/80"
        >
          <Mail aria-hidden="true" className="size-3.5 shrink-0" />
          <span>{siteConfig.supportEmail}</span>
        </a>
      </p>
    );
  };

  const ctaContent = renderCta();
  const supportNoteContent = renderSupportNote();

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={cn(
        isCompact ? "py-10 sm:py-12" : "py-14 sm:py-16 lg:py-20",
        className
      )}
    >
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}

      <Container className={isSplit ? undefined : "max-w-3xl"}>
        <div
          className={
            isSplit
              ? "grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12"
              : "space-y-8"
          }
        >
          {/* Editorial Section Header */}
          <div
            className={cn(
              "space-y-3",
              isSplit
                ? "lg:col-span-4 lg:sticky lg:top-[calc(var(--site-header-height)+1.25rem)] lg:self-start"
                : "text-center"
            )}
          >
            {eyebrow ? (
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                {eyebrow}
              </p>
            ) : null}

            <HeadingTag
              id={headingId}
              className={cn(
                "font-editorial leading-[1.08] text-foreground",
                isCompact
                  ? "text-2xl sm:text-3xl"
                  : "text-3xl sm:text-4xl lg:text-[2.75rem]"
              )}
            >
              {title}
            </HeadingTag>

            {description ? (
              <p
                className={cn(
                  "text-sm leading-relaxed text-muted-foreground sm:text-base",
                  !isSplit && "mx-auto max-w-xl"
                )}
              >
                {description}
              </p>
            ) : null}

            {isSplit && (ctaContent || supportNoteContent) ? (
              <div className="space-y-4 pt-2">
                {ctaContent}
                {supportNoteContent}
              </div>
            ) : null}
          </div>

          {/* Filter Bar + Accordion Content */}
          <div
            className={cn(
              "space-y-5",
              isSplit ? "lg:col-span-8" : undefined
            )}
          >
            {shouldRenderCategoryTabs || showSearch ? (
              <div className="space-y-4">
                {renderSearchBar()}
                {renderCategoryTabs()}
              </div>
            ) : null}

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
                  allowMultiple={allowMultiple}
                  defaultOpenFirst={defaultOpenFirst}
                  showCategoryBadge={shouldShowCategoryBadge}
                  compact={isCompact}
                />
              </div>
            )}

            {!isSplit ? ctaContent : null}
            {!isSplit ? supportNoteContent : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
