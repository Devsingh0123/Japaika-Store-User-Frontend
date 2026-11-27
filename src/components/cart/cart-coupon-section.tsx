"use client";

import { useId, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Loader2,
  Tag,
  Ticket,
  X,
} from "lucide-react";
import {
  formatCouponExpiry,
  formatDiscountPercentage,
  getPublicCouponEligibility,
} from "@/lib/coupon-helpers";
import { formatPrice } from "@/lib/format";
import type { MarketCountry, MarketCurrency } from "@/lib/market";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { AppliedCouponSummary, PublicCouponItem } from "@/types/coupon";

export interface CartCouponSectionProps {
  country: MarketCountry;
  currency: MarketCurrency;
  currentSubtotal: number;
  hasPurchasableItems: boolean;
  variant: "page" | "drawer";
  appliedCouponCode: string | null;
  appliedCoupon: AppliedCouponSummary | null;
  discountAmount: number;
  isApplying: boolean;
  applyingCode: string | null;
  isRevalidating: boolean;
  applyError: string | null;
  networkValidationError: string | null;
  couponNotice: string | null;
  publicCoupons: PublicCouponItem[];
  isLoadingPublicCoupons: boolean;
  hasPublicCouponsError: boolean;
  onApplyCoupon: (code: string) => Promise<boolean>;
  onRemoveCoupon: () => void;
  onClearApplyError: () => void;
  onDismissNotice: () => void;
  onRetryValidation: () => void;
  onRetryPublicCoupons: () => void;
}

export function CartCouponSection({
  currency,
  currentSubtotal,
  hasPurchasableItems,
  variant,
  appliedCouponCode,
  appliedCoupon,
  discountAmount,
  isApplying,
  applyingCode,
  isRevalidating,
  applyError,
  networkValidationError,
  couponNotice,
  publicCoupons,
  isLoadingPublicCoupons,
  hasPublicCouponsError,
  onApplyCoupon,
  onRemoveCoupon,
  onClearApplyError,
  onDismissNotice,
  onRetryValidation,
  onRetryPublicCoupons,
}: CartCouponSectionProps) {
  const inputId = useId();
  const errorId = useId();
  const offersPanelId = useId();

  const [codeInput, setCodeInput] = useState("");
  const [isDrawerExpanded, setIsDrawerExpanded] = useState(false);
  const [isOffersOpen, setIsOffersOpen] = useState(false);

  const isDrawer = variant === "drawer";
  const showForm = !isDrawer || isDrawerExpanded;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await onApplyCoupon(codeInput);
    if (ok) {
      setCodeInput("");
      if (isDrawer) {
        setIsDrawerExpanded(false);
      }
    }
  }

  async function handleApplyPublicCoupon(code: string) {
    onClearApplyError();
    const ok = await onApplyCoupon(code);
    if (ok) {
      setCodeInput("");
      if (isDrawer) {
        setIsDrawerExpanded(false);
      }
    }
  }

  const offersCount = publicCoupons.length;

  return (
    <section
      aria-label="Coupon and offers"
      className={cn(isDrawer ? "space-y-2.5" : "space-y-3")}
    >
      {/* Active Applied Coupon Pill */}
      {appliedCouponCode ? (
        <div
          className={cn(
            "flex items-start justify-between gap-2.5 rounded-xl border border-success/25 bg-success-soft px-3.5 py-2.5 text-sm",
            isDrawer && "rounded-lg px-3 py-2"
          )}
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Tag aria-hidden="true" className="size-3.5 shrink-0 text-success" />
              <span className="font-mono text-xs font-semibold tracking-wider text-success">
                {appliedCouponCode}
              </span>
              {appliedCoupon ? (
                <Badge variant="success" className="px-2 py-0 text-[11px]">
                  {formatDiscountPercentage(appliedCoupon.discountPercentage)} OFF
                </Badge>
              ) : isRevalidating ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Loader2 aria-hidden="true" className="size-3 animate-spin" />
                  Verifying…
                </span>
              ) : null}
            </div>

            {appliedCoupon && discountAmount > 0 ? (
              <p className="text-xs font-medium text-success tabular-nums">
                You save {formatPrice(discountAmount, currency)}
                {appliedCoupon.description
                  ? ` · ${appliedCoupon.description}`
                  : ""}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {isDrawer ? (
              <button
                type="button"
                onClick={() => setIsDrawerExpanded((prev) => !prev)}
                className="inline-flex min-h-9 items-center rounded-md px-2 text-xs font-medium text-primary transition-colors hover:bg-background/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                {isDrawerExpanded ? "Close" : "Change"}
              </button>
            ) : null}
            <button
              type="button"
              onClick={onRemoveCoupon}
              aria-label={`Remove coupon ${appliedCouponCode}`}
              className="inline-flex size-9 items-center justify-center rounded-md text-success transition-colors hover:bg-success/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Transient Network Re-validation Error */}
      {networkValidationError ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-xs text-foreground"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-warning"
            />
            <span>{networkValidationError}</span>
          </div>
          <button
            type="button"
            onClick={onRetryValidation}
            className="shrink-0 font-semibold text-accent underline underline-offset-2 hover:text-primary"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Auto-Removal / Invalidation Notice */}
      {couponNotice ? (
        <div
          role="status"
          className="flex items-start justify-between gap-2 rounded-lg border border-warning/30 bg-warning-soft px-3 py-2 text-xs text-foreground"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-warning"
            />
            <span className="leading-relaxed">{couponNotice}</span>
          </div>
          <button
            type="button"
            onClick={onDismissNotice}
            aria-label="Dismiss coupon notice"
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
          >
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      ) : null}

      {/* Drawer Collapsed Trigger */}
      {isDrawer && !appliedCouponCode ? (
        <button
          type="button"
          onClick={() => setIsDrawerExpanded((prev) => !prev)}
          aria-expanded={isDrawerExpanded}
          className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle/70 px-3.5 py-2 text-left text-xs font-medium text-foreground transition-colors hover:border-accent/40 hover:bg-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <span className="inline-flex items-center gap-2">
            <Ticket aria-hidden="true" className="size-4 text-accent" />
            <span>
              Have a coupon code?
              {offersCount > 0 ? ` (${offersCount} available)` : ""}
            </span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 text-muted-foreground transition-transform duration-200",
              isDrawerExpanded && "rotate-180"
            )}
          />
        </button>
      ) : null}

      {/* Manual Entry Form & Public Offers */}
      <AnimatePresence initial={false}>
        {showForm ? (
          <motion.div
            key="coupon-panel"
            initial={isDrawer ? { height: 0, opacity: 0 } : false}
            animate={{ height: "auto", opacity: 1 }}
            exit={isDrawer ? { height: 0, opacity: 0 } : undefined}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className={cn(isDrawer && "overflow-hidden")}
          >
            <div className="space-y-2.5 pt-0.5">
              {/* Manual Code Input Form (supports both Public and Hidden codes) */}
              <form onSubmit={handleSubmit} noValidate className="space-y-1.5">
                {!isDrawer ? (
                  <label
                    htmlFor={inputId}
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Coupon Code
                  </label>
                ) : null}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id={inputId}
                    type="text"
                    value={codeInput}
                    onChange={(event) => {
                      setCodeInput(event.target.value.toUpperCase());
                      if (applyError) {
                        onClearApplyError();
                      }
                    }}
                    placeholder="Enter coupon code"
                    aria-label="Coupon code"
                    aria-invalid={Boolean(applyError)}
                    aria-describedby={applyError ? errorId : undefined}
                    autoCapitalize="characters"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={32}
                    disabled={isApplying || !hasPurchasableItems}
                    className="h-11 flex-1 font-mono text-xs tracking-wider uppercase placeholder:font-sans placeholder:tracking-normal placeholder:normal-case"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="default"
                    disabled={
                      isApplying ||
                      !hasPurchasableItems ||
                      codeInput.trim().length === 0
                    }
                    className="h-11 shrink-0 px-5 text-xs font-semibold"
                  >
                    {isApplying && applyingCode === codeInput.trim().toUpperCase() ? (
                      <>
                        <Loader2
                          aria-hidden="true"
                          className="size-3.5 animate-spin"
                        />
                        <span>Applying…</span>
                      </>
                    ) : (
                      <span>{appliedCouponCode ? "Replace" : "Apply"}</span>
                    )}
                  </Button>
                </div>

                {applyError ? (
                  <p
                    id={errorId}
                    role="alert"
                    className="flex items-start gap-1.5 pt-0.5 text-xs text-destructive"
                  >
                    <AlertCircle
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0"
                    />
                    <span>{applyError}</span>
                  </p>
                ) : null}
              </form>

              {/* Public Coupons Disclosure & List */}
              {isLoadingPublicCoupons ? (
                <div
                  aria-busy="true"
                  aria-label="Loading available coupons"
                  className="space-y-2 pt-1"
                >
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-16 w-full rounded-lg" />
                </div>
              ) : hasPublicCouponsError ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle/60 px-3 py-2 text-xs text-muted-foreground">
                  <span>Could not load available offers.</span>
                  <button
                    type="button"
                    onClick={onRetryPublicCoupons}
                    className="font-semibold text-accent underline underline-offset-2 hover:text-primary"
                  >
                    Retry
                  </button>
                </div>
              ) : offersCount > 0 ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setIsOffersOpen((prev) => !prev)}
                    aria-expanded={isOffersOpen}
                    aria-controls={offersPanelId}
                    className="inline-flex min-h-9 w-full items-center justify-between gap-2 rounded-lg px-1 text-xs font-medium text-accent transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Ticket aria-hidden="true" className="size-3.5" />
                      <span>
                        {isOffersOpen ? "Hide" : "View"} available offers (
                        {offersCount})
                      </span>
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "size-3.5 transition-transform duration-200",
                        isOffersOpen && "rotate-180"
                      )}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOffersOpen ? (
                      <motion.div
                        id={offersPanelId}
                        key="offers-list"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <ul
                          className={cn(
                            "space-y-2 pb-0.5",
                            isDrawer && "max-h-44 overflow-y-auto pr-0.5"
                          )}
                        >
                          {publicCoupons.map((coupon) => {
                            const isApplied =
                              appliedCouponCode === coupon.code;
                            const isApplyingThis =
                              isApplying && applyingCode === coupon.code;
                            const eligibility = getPublicCouponEligibility(
                              coupon,
                              currentSubtotal
                            );
                            const maxDiscountNum = coupon.maxDiscount
                              ? Number(coupon.maxDiscount)
                              : 0;
                            const expiryLabel = formatCouponExpiry(
                              coupon.expiresAt
                            );

                            return (
                              <li
                                key={coupon.code}
                                className={cn(
                                  "rounded-xl border p-3 transition-colors",
                                  isApplied
                                    ? "border-success/35 bg-success-soft/60"
                                    : "border-border bg-surface-subtle/50"
                                )}
                              >
                                <div className="flex items-start justify-between gap-2.5">
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="rounded-md border border-dashed border-accent/50 bg-accent-soft px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-accent-soft-foreground">
                                        {coupon.code}
                                      </span>
                                      <span className="text-xs font-semibold text-foreground">
                                        {formatDiscountPercentage(
                                          coupon.discountPercentage
                                        )}{" "}
                                        off
                                        {maxDiscountNum > 0
                                          ? ` up to ${formatPrice(maxDiscountNum, currency)}`
                                          : ""}
                                      </span>
                                    </div>

                                    {coupon.description ? (
                                      <p className="text-xs leading-snug text-muted-foreground">
                                        {coupon.description}
                                      </p>
                                    ) : null}

                                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-muted-foreground tabular-nums">
                                      {eligibility.minSubtotal > 0 ? (
                                        <span>
                                          Min. order{" "}
                                          {formatPrice(
                                            eligibility.minSubtotal,
                                            currency
                                          )}
                                        </span>
                                      ) : (
                                        <span>No minimum order</span>
                                      )}
                                      {expiryLabel ? (
                                        <span>· {expiryLabel}</span>
                                      ) : null}
                                    </div>

                                    {!isApplied && !eligibility.isEligible ? (
                                      <p className="text-[11px] font-medium text-warning tabular-nums">
                                        Add{" "}
                                        {formatPrice(
                                          eligibility.shortfall,
                                          currency
                                        )}{" "}
                                        more to unlock
                                      </p>
                                    ) : null}
                                  </div>

                                  <div className="shrink-0">
                                    {isApplied ? (
                                      <span className="inline-flex min-h-9 items-center gap-1 rounded-md bg-success-soft px-2.5 text-xs font-semibold text-success">
                                        <Check
                                          aria-hidden="true"
                                          className="size-3.5"
                                        />
                                        <span>Applied</span>
                                      </span>
                                    ) : (
                                      <Button
                                        type="button"
                                        variant={
                                          eligibility.isEligible
                                            ? "default"
                                            : "outline"
                                        }
                                        size="sm"
                                        disabled={
                                          isApplying || !hasPurchasableItems
                                        }
                                        onClick={() =>
                                          void handleApplyPublicCoupon(
                                            coupon.code
                                          )
                                        }
                                        className="min-h-9 px-3 text-xs font-semibold"
                                      >
                                        {isApplyingThis ? (
                                          <Loader2
                                            aria-hidden="true"
                                            className="size-3.5 animate-spin"
                                          />
                                        ) : (
                                          <span>Apply</span>
                                        )}
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
