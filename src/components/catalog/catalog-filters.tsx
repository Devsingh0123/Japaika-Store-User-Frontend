"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  buildCatalogHref,
  getPricePresets,
  parsePriceInput,
  type CatalogQueryState,
} from "@/lib/catalog-query";
import {
  DEFAULT_COUNTRY,
  getMarketConfig,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import type { CategoryDetail, CategoryItem, ProductType } from "@/types/catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

interface SharedFilterSectionsProps {
  idPrefix: string;
  basePath: string;
  country: MarketCountry;
  state: CatalogQueryState;
  categories: CategoryItem[];
  lockedCategory?: CategoryDetail;
  isInstantMode: boolean;
  minInput?: string;
  maxInput?: string;
  onMinInputChange?: (value: string) => void;
  onMaxInputChange?: (value: string) => void;
  onUpdateFilter: (patch: Partial<CatalogQueryState>) => void;
  onNavigateLink?: () => void;
}

function FilterSections({
  idPrefix,
  country,
  state,
  categories,
  lockedCategory,
  isInstantMode,
  minInput,
  maxInput,
  onMinInputChange,
  onMaxInputChange,
  onUpdateFilter,
  onNavigateLink,
}: SharedFilterSectionsProps) {
  const market = getMarketConfig(country);
  const pricePresets = getPricePresets(country);

  const handlePriceFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const rawMin = String(formData.get("minPrice") ?? "");
    const rawMax = String(formData.get("maxPrice") ?? "");
    onUpdateFilter({
      minPrice: parsePriceInput(rawMin),
      maxPrice: parsePriceInput(rawMax),
    });
  };

  return (
    <div className="space-y-6">
      {/* Category Navigation / Filter */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold tracking-wide text-foreground uppercase">
          {lockedCategory ? "Collection" : "Categories"}
        </legend>

        {lockedCategory ? (
          <div className="space-y-1.5 pt-1">
            {lockedCategory.parent ? (
              <Link
                href={localizePath(`/categories/${lockedCategory.parent.slug}`, country)}
                onClick={onNavigateLink}
                className="flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-accent"
              >
                <ArrowLeft aria-hidden="true" className="size-3.5" />
                <span>All {lockedCategory.parent.name}</span>
              </Link>
            ) : (
              <Link
                href={localizePath("/products", country)}
                onClick={onNavigateLink}
                className="flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-accent"
              >
                <ArrowLeft aria-hidden="true" className="size-3.5" />
                <span>All Collections</span>
              </Link>
            )}

            {lockedCategory.subcategories.length > 0 ? (
              <ul className="space-y-1 pt-1">
                {lockedCategory.subcategories.map((sub) => (
                  <li key={sub.id}>
                    <Link
                      href={localizePath(`/categories/${sub.slug}`, country)}
                      onClick={onNavigateLink}
                      className="flex min-h-10 items-center justify-between rounded-lg px-2.5 text-sm text-foreground/90 transition-colors hover:bg-secondary/60 hover:text-accent"
                    >
                      <span className="truncate">{sub.name}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {sub.productCount}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <ul className="space-y-0.5 pt-1">
            <li>
              <button
                type="button"
                onClick={() => onUpdateFilter({ category: undefined })}
                aria-pressed={!state.category}
                className={cn(
                  "flex min-h-10 w-full items-center justify-between rounded-lg px-2.5 text-left text-sm transition-colors hover:bg-secondary/60",
                  !state.category
                    ? "bg-accent-soft font-medium text-accent-soft-foreground"
                    : "text-foreground/90"
                )}
              >
                <span>All Categories</span>
              </button>
            </li>

            {categories.map((cat) => {
              const isRootActive = state.category === cat.slug;
              return (
                <li key={cat.id} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateFilter({
                        category: isRootActive ? undefined : cat.slug,
                      })
                    }
                    aria-pressed={isRootActive}
                    className={cn(
                      "flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-sm transition-colors hover:bg-secondary/60",
                      isRootActive
                        ? "bg-accent-soft font-medium text-accent-soft-foreground"
                        : "text-foreground/90"
                    )}
                  >
                    <span className="truncate">{cat.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {cat.productCount}
                    </span>
                  </button>

                  {cat.subcategories.length > 0 ? (
                    <ul className="ml-3 space-y-0.5 border-l border-border pl-2.5">
                      {cat.subcategories.map((sub) => {
                        const isSubActive = state.category === sub.slug;
                        return (
                          <li key={sub.id}>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateFilter({
                                  category: isSubActive ? undefined : sub.slug,
                                })
                              }
                              aria-pressed={isSubActive}
                              className={cn(
                                "flex min-h-9 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-xs transition-colors hover:bg-secondary/60",
                                isSubActive
                                  ? "bg-accent-soft font-medium text-accent-soft-foreground"
                                  : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              <span className="truncate">{sub.name}</span>
                              <span className="shrink-0 tabular-nums">
                                {sub.productCount}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>

      <Separator />

      {/* Availability & Highlights */}
      <fieldset className="space-y-1">
        <legend className="pb-1 text-xs font-semibold tracking-wide text-foreground uppercase">
          Availability &amp; Highlights
        </legend>

        <label
          htmlFor={`${idPrefix}-in-stock`}
          className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-2 text-sm text-foreground/90 transition-colors hover:bg-secondary/60"
        >
          <span>In Stock Only</span>
          <input
            id={`${idPrefix}-in-stock`}
            type="checkbox"
            checked={Boolean(state.inStock)}
            onChange={() =>
              onUpdateFilter({ inStock: state.inStock ? undefined : true })
            }
            className="size-4 rounded border-input accent-accent"
          />
        </label>

        <label
          htmlFor={`${idPrefix}-on-sale`}
          className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-2 text-sm text-foreground/90 transition-colors hover:bg-secondary/60"
        >
          <span>On Sale</span>
          <input
            id={`${idPrefix}-on-sale`}
            type="checkbox"
            checked={Boolean(state.onSale)}
            onChange={() =>
              onUpdateFilter({ onSale: state.onSale ? undefined : true })
            }
            className="size-4 rounded border-input accent-accent"
          />
        </label>

        <label
          htmlFor={`${idPrefix}-featured`}
          className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-2 text-sm text-foreground/90 transition-colors hover:bg-secondary/60"
        >
          <span>Featured Pieces</span>
          <input
            id={`${idPrefix}-featured`}
            type="checkbox"
            checked={Boolean(state.featured)}
            onChange={() =>
              onUpdateFilter({ featured: state.featured ? undefined : true })
            }
            className="size-4 rounded border-input accent-accent"
          />
        </label>

        <label
          htmlFor={`${idPrefix}-best-seller`}
          className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-2 text-sm text-foreground/90 transition-colors hover:bg-secondary/60"
        >
          <span>Best Sellers</span>
          <input
            id={`${idPrefix}-best-seller`}
            type="checkbox"
            checked={Boolean(state.bestSeller)}
            onChange={() =>
              onUpdateFilter({
                bestSeller: state.bestSeller ? undefined : true,
              })
            }
            className="size-4 rounded border-input accent-accent"
          />
        </label>
      </fieldset>

      <Separator />

      {/* Price Range */}
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold tracking-wide text-foreground uppercase">
          Price Range ({market.currency})
        </legend>

        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {pricePresets.map((preset) => {
            const isSelected =
              state.minPrice === preset.minPrice &&
              state.maxPrice === preset.maxPrice;

            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() =>
                  onUpdateFilter(
                    isSelected
                      ? { minPrice: undefined, maxPrice: undefined }
                      : {
                          minPrice: preset.minPrice,
                          maxPrice: preset.maxPrice,
                        }
                  )
                }
                className={cn(
                  "inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-medium transition-colors",
                  isSelected
                    ? "border-accent bg-accent text-accent-foreground"
                    : "border-border bg-card text-foreground/85 hover:border-foreground/30 hover:bg-secondary/60"
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {isInstantMode ? (
          <form
            key={`${country}-${state.minPrice ?? ""}-${state.maxPrice ?? ""}`}
            onSubmit={handlePriceFormSubmit}
            className="space-y-2.5 pt-1"
          >
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-min-price`}
                  className="mb-1 block text-[11px] font-medium text-muted-foreground"
                >
                  Min ({market.symbol})
                </label>
                <Input
                  id={`${idPrefix}-min-price`}
                  name="minPrice"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  defaultValue={
                    state.minPrice !== undefined ? String(state.minPrice) : ""
                  }
                  placeholder="0"
                  className="h-10 px-2.5 text-sm tabular-nums"
                />
              </div>
              <div>
                <label
                  htmlFor={`${idPrefix}-max-price`}
                  className="mb-1 block text-[11px] font-medium text-muted-foreground"
                >
                  Max ({market.symbol})
                </label>
                <Input
                  id={`${idPrefix}-max-price`}
                  name="maxPrice"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  defaultValue={
                    state.maxPrice !== undefined ? String(state.maxPrice) : ""
                  }
                  placeholder="Any"
                  className="h-10 px-2.5 text-sm tabular-nums"
                />
              </div>
            </div>
            <Button type="submit" variant="outline" size="sm" className="w-full">
              Apply Price Range
            </Button>
          </form>
        ) : (
          <div className="grid grid-cols-2 gap-2 pt-1">
            <div>
              <label
                htmlFor={`${idPrefix}-min-price`}
                className="mb-1 block text-[11px] font-medium text-muted-foreground"
              >
                Min ({market.symbol})
              </label>
              <Input
                id={`${idPrefix}-min-price`}
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={minInput ?? ""}
                onChange={(event) => onMinInputChange?.(event.target.value)}
                placeholder="0"
                className="h-10 px-2.5 text-sm tabular-nums"
              />
            </div>
            <div>
              <label
                htmlFor={`${idPrefix}-max-price`}
                className="mb-1 block text-[11px] font-medium text-muted-foreground"
              >
                Max ({market.symbol})
              </label>
              <Input
                id={`${idPrefix}-max-price`}
                type="number"
                min={0}
                step={1}
                inputMode="numeric"
                value={maxInput ?? ""}
                onChange={(event) => onMaxInputChange?.(event.target.value)}
                placeholder="Any"
                className="h-10 px-2.5 text-sm tabular-nums"
              />
            </div>
          </div>
        )}
      </fieldset>

      <Separator />

      {/* Product Format */}
      <fieldset className="space-y-1">
        <legend className="pb-1 text-xs font-semibold tracking-wide text-foreground uppercase">
          Product Format
        </legend>

        {(
          [
            { value: undefined, label: "All Formats" },
            { value: "simple", label: "Single Piece" },
            { value: "variant", label: "Multi-Option" },
          ] as { value: ProductType | undefined; label: string }[]
        ).map((option) => {
          const checked = state.productType === option.value;
          const inputId = `${idPrefix}-type-${option.value ?? "all"}`;
          return (
            <label
              key={inputId}
              htmlFor={inputId}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-2 text-sm text-foreground/90 transition-colors hover:bg-secondary/60"
            >
              <span>{option.label}</span>
              <input
                id={inputId}
                type="radio"
                name={`${idPrefix}-product-type`}
                checked={checked}
                onChange={() => onUpdateFilter({ productType: option.value })}
                className="size-4 border-input accent-accent"
              />
            </label>
          );
        })}
      </fieldset>
    </div>
  );
}

export interface CatalogFiltersProps {
  basePath: string;
  country?: MarketCountry;
  state: CatalogQueryState;
  categories: CategoryItem[];
  lockedCategory?: CategoryDetail;
  activeFilterCount: number;
  clearAllHref: string;
}

export function CatalogFiltersSidebar({
  basePath,
  country = DEFAULT_COUNTRY,
  state,
  categories,
  lockedCategory,
  activeFilterCount,
  clearAllHref,
}: CatalogFiltersProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleUpdateFilter = (patch: Partial<CatalogQueryState>) => {
    const nextHref = buildCatalogHref(basePath, state, patch, {
      lockedCategorySlug: lockedCategory?.slug,
    });
    startTransition(() => {
      router.push(nextHref, { scroll: false });
    });
  };

  return (
    <aside
      aria-label="Catalog filters"
      className="hidden w-64 shrink-0 lg:block xl:w-72"
    >
      <div
        className={cn(
          "sticky top-[calc(var(--site-header-height)+1.25rem)] rounded-2xl border border-border/90 bg-card p-5 transition-opacity duration-150",
          isPending && "opacity-75"
        )}
      >
        <div className="mb-5 flex items-center justify-between gap-2 border-b border-border pb-3.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
            Refine Collection
          </h2>
          {activeFilterCount > 0 ? (
            <Link
              href={clearAllHref}
              className="text-xs font-semibold text-accent underline-offset-4 hover:underline"
            >
              Clear all
            </Link>
          ) : null}
        </div>

        <FilterSections
          idPrefix="desktop-filter"
          basePath={basePath}
          country={country}
          state={state}
          categories={categories}
          lockedCategory={lockedCategory}
          isInstantMode
          onUpdateFilter={handleUpdateFilter}
        />
      </div>
    </aside>
  );
}

export function CatalogMobileFilters({
  basePath,
  country = DEFAULT_COUNTRY,
  state,
  categories,
  lockedCategory,
  activeFilterCount,
  clearAllHref,
}: CatalogFiltersProps) {
  const router = useRouter();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<CatalogQueryState>(state);
  const [minInput, setMinInput] = useState(
    state.minPrice !== undefined ? String(state.minPrice) : ""
  );
  const [maxInput, setMaxInput] = useState(
    state.maxPrice !== undefined ? String(state.maxPrice) : ""
  );

  const openDrawer = () => {
    setDraft(state);
    setMinInput(state.minPrice !== undefined ? String(state.minPrice) : "");
    setMaxInput(state.maxPrice !== undefined ? String(state.maxPrice) : "");
    setIsOpen(true);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleDraftPatch = (patch: Partial<CatalogQueryState>) => {
    if ("minPrice" in patch || "maxPrice" in patch) {
      setMinInput(patch.minPrice !== undefined ? String(patch.minPrice) : "");
      setMaxInput(patch.maxPrice !== undefined ? String(patch.maxPrice) : "");
    }
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleApply = () => {
    const finalPatch: Partial<CatalogQueryState> = {
      ...draft,
      minPrice: parsePriceInput(minInput),
      maxPrice: parsePriceInput(maxInput),
      page: 1,
    };
    const nextHref = buildCatalogHref(basePath, state, finalPatch, {
      lockedCategorySlug: lockedCategory?.slug,
    });
    setIsOpen(false);
    router.push(nextHref, { scroll: false });
  };

  const handleClearDraftAndNavigate = () => {
    setIsOpen(false);
    router.push(clearAllHref, { scroll: false });
  };

  return (
    <div className="lg:hidden">
      <Button
        type="button"
        variant="outline"
        size="lg"
        onClick={openDrawer}
        aria-expanded={isOpen}
        aria-controls="mobile-catalog-filters-drawer"
        className="h-11 gap-2 px-4"
      >
        <SlidersHorizontal aria-hidden="true" className="size-4 text-accent" />
        <span>Filters</span>
        {activeFilterCount > 0 ? (
          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold leading-none text-primary-foreground tabular-nums">
            {activeFilterCount}
          </span>
        ) : null}
      </Button>

      {isOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setIsOpen(false)}
            className="animate-in fade-in-0 duration-200 fixed inset-0 bg-primary/40 backdrop-blur-[1px]"
          />

          <aside
            id="mobile-catalog-filters-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Filter products"
            className="animate-in slide-in-from-left duration-200 fixed inset-y-0 left-0 flex w-[88vw] max-w-sm flex-col bg-background shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
              <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                Filter Collection
              </h2>
              <Button
                ref={closeButtonRef}
                type="button"
                variant="ghost"
                size="icon-touch"
                onClick={() => setIsOpen(false)}
                aria-label="Close filters"
              >
                <X aria-hidden="true" className="size-5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-5">
              <FilterSections
                idPrefix="mobile-filter"
                basePath={basePath}
                country={country}
                state={draft}
                categories={categories}
                lockedCategory={lockedCategory}
                isInstantMode={false}
                minInput={minInput}
                maxInput={maxInput}
                onMinInputChange={setMinInput}
                onMaxInputChange={setMaxInput}
                onUpdateFilter={handleDraftPatch}
                onNavigateLink={() => setIsOpen(false)}
              />
            </div>

            <div className="flex items-center gap-3 border-t border-border bg-card px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleClearDraftAndNavigate}
                className="flex-1"
              >
                Clear All
              </Button>
              <Button
                type="button"
                variant="default"
                size="lg"
                onClick={handleApply}
                className="flex-1"
              >
                Apply Filters
              </Button>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
