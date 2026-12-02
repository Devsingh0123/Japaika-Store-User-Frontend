"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ShoppingBag,
} from "lucide-react";
import { localizePath, type MarketCountry } from "@/lib/market";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export interface ThankYouClientProps {
  country: MarketCountry;
  orderNumber: string | null;
  customerEmail?: string | null;
}

/**
 * Dedicated Thank You confirmation view reached once payment succeeds
 * (or directly via /[country]/thank-you) with manual links to inspect orders or shop.
 */
export function ThankYouClient({
  country,
  orderNumber,
  customerEmail = null,
}: ThankYouClientProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function handleCopyOrderNumber() {
    if (!orderNumber) {
      return;
    }

    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Ignore clipboard permission errors cleanly
    }
  }

  const ordersListHref = localizePath("/account?tab=orders", country);
  const primaryHref = orderNumber
    ? localizePath(`/orders/${encodeURIComponent(orderNumber)}`, country)
    : ordersListHref;
  const primaryLabel = orderNumber ? "View Order Details" : "View My Orders";
  const productsHref = localizePath("/products", country);

  return (
    <Container className="py-12 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-xl rounded-2xl border border-border/80 bg-card p-6 text-center shadow-[0_1px_2px_rgba(26,35,50,0.03)] sm:p-10">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
          <CheckCircle2 aria-hidden="true" className="size-7" />
        </div>

        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-accent">
          Order Confirmed
        </p>

        <h1 className="font-editorial mt-2 text-3xl leading-[1.08] text-foreground sm:text-4xl lg:text-[2.65rem]">
          Thank You for Your Order
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
          {customerEmail
            ? `Your payment has been received. A confirmation email has been sent to ${customerEmail}.`
            : "Your order has been received. You can view your order details and updates anytime from your account."}
        </p>

        {orderNumber ? (
          <div className="mt-6 flex justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-xl border border-border/80 bg-surface-subtle/60 px-4 py-2.5">
              <span className="text-xs font-medium text-muted-foreground">
                Order
              </span>
              <span className="font-mono text-sm font-semibold text-foreground select-all">
                {orderNumber}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyOrderNumber()}
                aria-label={
                  copied ? `Copied ${orderNumber}` : `Copy ${orderNumber}`
                }
                className="inline-flex min-h-8 items-center gap-1 rounded-md border border-border bg-card px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                {copied ? (
                  <>
                    <Check aria-hidden="true" className="size-3 text-success" />
                    <span className="text-success">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy aria-hidden="true" className="size-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <span className="sr-only" aria-live="polite">
                {copied ? `Order ${orderNumber} copied to clipboard` : ""}
              </span>
            </div>
          </div>
        ) : null}

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={primaryHref}
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "min-h-11 gap-2"
            )}
          >
            <span>{primaryLabel}</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>

          <Link
            href={productsHref}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "min-h-11 gap-2"
            )}
          >
            <ShoppingBag aria-hidden="true" className="size-4" />
            <span>Continue Shopping</span>
          </Link>
        </div>

        {orderNumber ? (
          <p className="mt-5 text-xs text-muted-foreground">
            <Link
              href={ordersListHref}
              className="underline underline-offset-4 transition-colors hover:text-accent"
            >
              View all orders in My Account
            </Link>
          </p>
        ) : null}
      </div>
    </Container>
  );
}
