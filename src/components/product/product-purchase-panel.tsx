"use client";

import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Award,
  Check,
  Lock,
  Minus,
  Plus,
  Share2,
  ShoppingBag,
  Zap,
} from "lucide-react";
import { buildBuyNowCheckoutPath, saveBuyNowItem } from "@/lib/buy-now";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/format";
import { localizePath } from "@/lib/market";
import { queryKeys } from "@/lib/query/query-keys";
import {
  getOptionValueAvailability,
  getStockStatusSummary,
  getVariantPricingSummary,
  resolveInitialVariant,
  selectVariantForOptionChange,
} from "@/lib/product-detail";
import type { ProductDetail } from "@/types/catalog";
import { useCartActions } from "@/hooks/use-cart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProductDetailsSections } from "@/components/product/product-details-sections";
import { StarRatingDisplay } from "@/components/reviews/star-rating";
import { WishlistToggleButton } from "@/components/wishlist/wishlist-toggle-button";

export interface ProductPurchasePanelProps {
  product: ProductDetail;
  initialVariantId?: string | null;
  canonicalUrl: string;
}

const TONE_BADGE_CLASSES = {
  in_stock: "bg-success-soft/80 text-success border-success/25",
  low_stock: "bg-warning-soft/80 text-warning border-warning/30",
  out_of_stock: "bg-muted text-muted-foreground border-border",
} as const;

const TONE_DOT_CLASSES = {
  in_stock: "bg-success",
  low_stock: "bg-warning",
  out_of_stock: "bg-muted-foreground",
} as const;

export function ProductPurchasePanel({
  product,
  initialVariantId,
  canonicalUrl,
}: ProductPurchasePanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const resolvedInitial = useMemo(
    () => resolveInitialVariant(product, initialVariantId),
    [product, initialVariantId]
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    resolvedInitial?.id ?? ""
  );
  const [quantity, setQuantity] = useState<number>(1);
  const [shareState, setShareState] = useState<"idle" | "copied">("idle");
  const [justAdded, setJustAdded] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  const router = useRouter();
  const queryClient = useQueryClient();
  const ctaSectionRef = useRef<HTMLDivElement>(null);
  const { addItem, getItemQuantity, openDrawer } = useCartActions(
    product.pricing.country
  );

  const selectedVariant = useMemo(() => {
    return (
      product.variants.find((v) => v.id === selectedVariantId) ??
      resolvedInitial ??
      product.variants[0]
    );
  }, [product.variants, selectedVariantId, resolvedInitial]);

  useEffect(() => {
    const target = ctaSectionRef.current;
    if (!target) {
      return;
    }

    const updateSticky = () => {
      const rect = target.getBoundingClientRect();
      setShowStickyBar(rect.bottom < 64);
    };

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(updateSticky, { threshold: 0 })
        : null;

    observer?.observe(target);
    window.addEventListener("scroll", updateSticky, { passive: true });
    window.addEventListener("resize", updateSticky, { passive: true });

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", updateSticky);
      window.removeEventListener("resize", updateSticky);
    };
  }, []);

  const syncVariantUrl = (variantId: string) => {
    if (typeof window === "undefined" || product.variants.length <= 1) {
      return;
    }
    const url = new URL(window.location.href);
    if (variantId === product.defaultVariantId) {
      url.searchParams.delete("variant");
    } else {
      url.searchParams.set("variant", variantId);
    }
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  };

  const handleSelectVariantId = (variantId: string) => {
    setSelectedVariantId(variantId);
    setQuantity(1);
    syncVariantUrl(variantId);
  };

  const isMultiVariant =
    product.productType === "variant" || product.variants.length > 1;
  const optionNames = useMemo(
    () => product.variantOptions.map((opt) => opt.name),
    [product.variantOptions]
  );
  const selectedOptions = selectedVariant?.optionValues ?? {};

  const pricing = getVariantPricingSummary(selectedVariant, product.tax);
  const stock = getStockStatusSummary(selectedVariant);
  const isOutOfStock = stock.tone === "out_of_stock";

  const existingInCartQty = getItemQuantity(selectedVariant.id);
  const liveMaxStock = isOutOfStock
    ? 0
    : Math.max(0, selectedVariant.stockQuantity);
  const remainingAddableStock = Math.max(0, liveMaxStock - existingInCartQty);
  const maxSelectableQty = Math.max(1, liveMaxStock);
  const safeQuantity = Math.min(quantity, maxSelectableQty);
  const isMaxInCart = !isOutOfStock && remainingAddableStock === 0;
  const addableQuantity = Math.min(safeQuantity, remainingAddableStock);

  const formattedEffectivePrice = formatPrice(
    pricing.effectiveNum,
    selectedVariant.currency
  );
  const formattedOriginalPrice = formatPrice(
    pricing.priceNum,
    selectedVariant.currency
  );
  const formattedSavings = formatPrice(
    pricing.savingsAmount,
    selectedVariant.currency
  );

  const handleAddToCart = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (isOutOfStock) {
      return;
    }
    if (isMaxInCart) {
      openDrawer();
      return;
    }
    addItem(product, selectedVariant, addableQuantity, { openDrawer: true });
    setQuantity(1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) {
      return;
    }
    const country = product.pricing.country;
    queryClient.setQueryData(
      queryKeys.catalog.productBySlug(country, product.slug),
      product
    );
    saveBuyNowItem({
      country,
      productId: product.id,
      variantId: selectedVariant.id,
      slug: product.slug,
      quantity: safeQuantity,
      addedAt: new Date().toISOString(),
    });
    router.push(buildBuyNowCheckoutPath(country));
  };

  const handleShare = async () => {
    const shareUrl =
      typeof window !== "undefined" ? window.location.href : canonicalUrl;

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: product.name,
          text: product.shortDescription ?? product.name,
          url: shareUrl,
        });
        return;
      } catch {
        // Fall through to clipboard copy when share dialog is dismissed or unavailable
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setShareState("copied");
        window.setTimeout(() => setShareState("idle"), 2400);
      } catch {
        // Ignore clipboard errors cleanly
      }
    }
  };

  return (
    <>
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-4"
      >
        {/* Category & Editorial Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(product.categories && product.categories.length > 0
              ? product.categories
              : [product.category]
            ).map((cat, index) => (
              <span key={cat.id} className="inline-flex items-center gap-1.5">
                {index > 0 ? (
                  <span
                    aria-hidden="true"
                    className="text-xs text-muted-foreground/60"
                  >
                    ·
                  </span>
                ) : null}
                <Link
                  href={localizePath(
                    `/categories/${cat.slug}`,
                    product.pricing.country
                  )}
                  className="text-xs font-semibold tracking-[0.12em] text-accent uppercase underline-offset-4 hover:underline"
                >
                  {cat.name}
                </Link>
              </span>
            ))}
          </div>

          {product.isFeatured ? (
            <Badge variant="accent">
              <span>Featured</span>
            </Badge>
          ) : null}

          {product.isBestSeller ? (
            <Badge variant="secondary" className="gap-1">
              <span>Best Seller</span>
            </Badge>
          ) : null}
        </div>

        {/* Title, Rating Anchor & Editorial Lead */}
        <div className="space-y-2">
          <h1 className="font-editorial text-3xl leading-[1.06] tracking-[-0.015em] text-foreground sm:text-4xl lg:text-[2.75rem]">
            {product.name}
          </h1>

          {product.ratingSummary && product.ratingSummary.totalReviews > 0 ? (
            <a
              href="#reviews"
              className="inline-flex w-fit items-center gap-2 rounded-lg py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <StarRatingDisplay
                rating={product.ratingSummary.averageRating}
                size="sm"
              />
              <span className="font-semibold text-foreground tabular-nums">
                {product.ratingSummary.averageRating.toFixed(1)}
              </span>
              <span className="underline underline-offset-4 tabular-nums">
                ({product.ratingSummary.totalReviews}{" "}
                {product.ratingSummary.totalReviews === 1
                  ? "review"
                  : "reviews"}
                )
              </span>
            </a>
          ) : null}

          {product.shortDescription ? (
            <p className="max-w-[58ch] text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              {product.shortDescription}
            </p>
          ) : null}
        </div>

        {/* Open Architectural Price & Stock Architecture */}
        <div className="space-y-2 border-y border-border/80 py-3">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selectedVariant.id}
              initial={prefersReducedMotion ? false : { opacity: 0.4, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0.4, y: -4 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5 tabular-nums"
            >
              <span className="text-3xl font-semibold tracking-tight text-foreground sm:text-[2.25rem]">
                {formattedEffectivePrice}
              </span>

              {pricing.hasSale ? (
                <>
                  <span className="text-base text-muted-foreground/80 line-through sm:text-lg">
                    {formattedOriginalPrice}
                  </span>
                  <Badge variant="accent">
                    Save {formattedSavings} ({pricing.discountPercent}% off)
                  </Badge>
                </>
              ) : null}
            </motion.div>
          </AnimatePresence>

          <p className="text-xs text-muted-foreground">{pricing.taxLabel}</p>

          {/* Live Availability Indicator */}
          <div className="flex flex-wrap items-center gap-3 pt-0.5">
            <span
              aria-live="polite"
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
                TONE_BADGE_CLASSES[stock.tone]
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "size-2 rounded-full",
                  TONE_DOT_CLASSES[stock.tone],
                  stock.tone === "low_stock" &&
                    !prefersReducedMotion &&
                    "animate-pulse"
                )}
              />
              <span>{stock.label}</span>
            </span>
            {stock.detail ? (
              <span className="text-xs text-muted-foreground">
                {stock.detail}
              </span>
            ) : null}
          </div>
        </div>

        {/* Multi-Variant Selection */}
        {isMultiVariant ? (
          product.variantOptions.length > 0 ? (
            <div className="space-y-4">
              {product.variantOptions.map((option) => {
                const activeOptionValue = selectedOptions[option.name];

                return (
                  <fieldset key={option.name} className="space-y-2.5">
                    <legend className="text-xs font-semibold tracking-wide text-foreground uppercase">
                      {option.name}:{" "}
                      <span className="font-medium text-muted-foreground normal-case">
                        {activeOptionValue || "Select"}
                      </span>
                    </legend>

                    <div className="flex flex-wrap gap-2">
                      {option.values.map((value) => {
                        const isSelected = activeOptionValue === value;
                        const status = getOptionValueAvailability(
                          product.variants,
                          selectedOptions,
                          option.name,
                          value
                        );
                        const isDisabled = status === "unavailable";
                        const inputId = `option-${option.name}-${value}`
                          .toLowerCase()
                          .replace(/[^a-z0-9-_]+/g, "-");

                        return (
                          <label
                            key={value}
                            htmlFor={inputId}
                            className={cn(
                              "relative inline-flex min-h-11 items-center justify-center overflow-hidden rounded-xl border px-4 py-2 text-sm font-medium transition-colors",
                              isDisabled
                                ? "cursor-not-allowed border-border/60 bg-muted/50 text-muted-foreground/60 line-through"
                                : isSelected
                                  ? "cursor-pointer border-accent text-accent-soft-foreground"
                                  : status === "out_of_stock"
                                    ? "cursor-pointer border-dashed border-border bg-card text-muted-foreground hover:border-foreground/30"
                                    : "cursor-pointer border-border bg-card text-foreground hover:border-foreground/35 hover:bg-secondary/60"
                            )}
                          >
                            {isSelected && !isDisabled ? (
                              <motion.span
                                layoutId={`variant-pill-${option.name}`}
                                transition={{
                                  type: "spring",
                                  stiffness: 420,
                                  damping: 34,
                                }}
                                className="pointer-events-none absolute inset-0 bg-accent-soft"
                              />
                            ) : null}
                            <input
                              id={inputId}
                              type="radio"
                              name={`variant-option-${option.name}`}
                              value={value}
                              checked={isSelected}
                              disabled={isDisabled}
                              onChange={() => {
                                const targetVariant =
                                  selectVariantForOptionChange(
                                    product.variants,
                                    optionNames,
                                    selectedOptions,
                                    option.name,
                                    value
                                  );
                                if (targetVariant) {
                                  handleSelectVariantId(targetVariant.id);
                                }
                              }}
                              className="sr-only"
                            />
                            <span className="relative z-10">{value}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          ) : (
            <fieldset className="space-y-2.5">
              <legend className="text-xs font-semibold tracking-wide text-foreground uppercase">
                Select Option:{" "}
                <span className="font-medium text-muted-foreground normal-case">
                  {selectedVariant.title?.trim() || "Standard"}
                </span>
              </legend>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {product.variants.map((variant, index) => {
                  const isSelected = variant.id === selectedVariant.id;
                  const label = variant.title?.trim() || `Option ${index + 1}`;
                  const inputId = `variant-choice-${variant.id}`;

                  return (
                    <label
                      key={variant.id}
                      htmlFor={inputId}
                      className={cn(
                        "relative flex min-h-12 cursor-pointer items-center justify-between gap-2 overflow-hidden rounded-xl border px-3.5 py-2.5 text-sm transition-colors",
                        isSelected
                          ? "border-accent bg-accent-soft text-accent-soft-foreground ring-1 ring-accent/35"
                          : !variant.inStock
                            ? "border-dashed border-border bg-card text-muted-foreground hover:border-foreground/30"
                            : "border-border bg-card text-foreground hover:border-foreground/35"
                      )}
                    >
                      <input
                        id={inputId}
                        type="radio"
                        name="variant-choice"
                        value={variant.id}
                        checked={isSelected}
                        onChange={() => handleSelectVariantId(variant.id)}
                        className="sr-only"
                      />
                      <span className="truncate font-medium">{label}</span>
                      <span className="shrink-0 text-xs tabular-nums">
                        {formatPrice(variant.effectivePrice, variant.currency)}
                        {!variant.inStock ? " · OOS" : ""}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )
        ) : null}

        {/* Add to Cart & Buy Now Purchase Form */}
        <div ref={ctaSectionRef} className="space-y-2.5">
          <form onSubmit={handleAddToCart} className="space-y-2.5">
            {!isOutOfStock ? (
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-xs font-semibold tracking-wide text-foreground uppercase">
                  Quantity
                </span>

                {selectedVariant.stockQuantity === 1 ? (
                  <span className="text-xs text-muted-foreground">
                    1 (Unique single-unit piece)
                  </span>
                ) : (
                  <div
                    role="group"
                    aria-label="Select quantity"
                    className="inline-flex items-center rounded-xl border border-border bg-card shadow-2xs"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((prev) => Math.max(1, prev - 1))
                      }
                      disabled={safeQuantity <= 1}
                      aria-label="Decrease quantity"
                      className="inline-flex size-11 items-center justify-center rounded-l-xl text-foreground transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40"
                    >
                      <Minus aria-hidden="true" className="size-3.5" />
                    </button>
                    <span
                      aria-live="polite"
                      className="min-w-10 text-center text-sm font-semibold text-foreground tabular-nums"
                    >
                      {safeQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((prev) =>
                          Math.min(maxSelectableQty, prev + 1)
                        )
                      }
                      disabled={safeQuantity >= maxSelectableQty}
                      aria-label="Increase quantity"
                      className="inline-flex size-11 items-center justify-center rounded-r-xl text-foreground transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40"
                    >
                      <Plus aria-hidden="true" className="size-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ) : null}

            {isOutOfStock ? (
              <Button
                type="submit"
                variant="outline"
                size="lg"
                disabled
                className="h-12 w-full gap-2 rounded-xl text-sm font-semibold"
              >
                <ShoppingBag aria-hidden="true" className="size-4" />
                <span>Currently Out of Stock</span>
              </Button>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <motion.div
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                >
                  <Button
                    type="submit"
                    variant="default"
                    size="lg"
                    className="h-12 w-full gap-2 rounded-xl text-sm font-semibold shadow-sm"
                  >
                    {justAdded ? (
                      <>
                        <Check aria-hidden="true" className="size-4" />
                        <span>Added to Cart</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag aria-hidden="true" className="size-4" />
                        <span>
                          {isMaxInCart
                            ? "In Cart — View Cart"
                            : addableQuantity > 1
                              ? `Add ${addableQuantity} to Cart`
                              : "Add to Cart"}
                        </span>
                      </>
                    )}
                  </Button>
                </motion.div>

                <motion.div
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                >
                  <Button
                    type="button"
                    variant="accent"
                    size="lg"
                    onClick={handleBuyNow}
                    className="h-12 w-full gap-2 rounded-xl text-sm font-semibold shadow-sm"
                  >
                    <Zap aria-hidden="true" className="size-4" />
                    <span>
                      {safeQuantity > 1 ? `Buy ${safeQuantity} Now` : "Buy Now"}
                    </span>
                  </Button>
                </motion.div>
              </div>
            )}
          </form>

          {existingInCartQty > 0 ? (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-subtle/75 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-foreground tabular-nums">
                {existingInCartQty}{" "}
                {existingInCartQty === 1 ? "unit" : "units"} of this piece in
                your cart
              </span>
              <button
                type="button"
                onClick={openDrawer}
                className="font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                View Cart
              </button>
            </div>
          ) : null}

          {/* Quiet Atelier Assurance Strip */}
          <div className="grid grid-cols-1 gap-2 rounded-xl border border-border/75 bg-surface-subtle/45 px-3.5 py-2.5 text-xs text-muted-foreground sm:grid-cols-2 sm:gap-3">
            <div className="flex items-center gap-2">
              <Award
                aria-hidden="true"
                className="size-4 shrink-0 text-accent"
              />
              <span className="truncate">
                {product.certificate?.label?.trim() || "Atelier Curated"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Lock aria-hidden="true" className="size-4 shrink-0 text-accent" />
              <span className="truncate">Secured by Razorpay</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <WishlistToggleButton
              variant="pdp"
              country={product.pricing.country}
              productId={product.id}
              slug={product.slug}
              variantId={selectedVariant.id}
              productName={product.name}
              product={product}
            />

            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handleShare}
              className="min-h-11 flex-1 gap-2 rounded-xl sm:flex-initial"
            >
              {shareState === "copied" ? (
                <>
                  <Check aria-hidden="true" className="size-4 text-success" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 aria-hidden="true" className="size-4" />
                  <span>Share Piece</span>
                </>
              )}
            </Button>

            <span className="sr-only" aria-live="polite">
              {shareState === "copied"
                ? "Product link copied to clipboard"
                : ""}
            </span>
          </div>
        </div>

        {/* Complete Scrollable Backend Product Narrative, Specs, Spiritual & Care, Certificate */}
        <ProductDetailsSections product={product} />
      </motion.div>

      {/* Mobile Sticky Bottom Action Bar */}
      <AnimatePresence>
        {showStickyBar ? (
          <motion.div
            initial={prefersReducedMotion ? false : { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { y: 24, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(26,35,50,0.16)] backdrop-blur-md md:hidden"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-foreground tabular-nums">
                  {formattedEffectivePrice}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {stock.label}
                </p>
              </div>
              {isOutOfStock ? (
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled
                  className="min-h-11 shrink-0 gap-2 px-5"
                >
                  <ShoppingBag aria-hidden="true" className="size-4" />
                  <span>Out of Stock</span>
                </Button>
              ) : (
                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => handleAddToCart()}
                    aria-label={isMaxInCart ? "View Cart" : "Add to Cart"}
                    className="min-h-11 gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                  >
                    <ShoppingBag aria-hidden="true" className="size-3.5" />
                    <span>{isMaxInCart ? "Cart" : "Add"}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="accent"
                    size="lg"
                    onClick={handleBuyNow}
                    className="min-h-11 gap-1.5 rounded-xl px-4 text-xs font-semibold"
                  >
                    <Zap aria-hidden="true" className="size-3.5" />
                    <span>Buy Now</span>
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
