"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ExternalLink, FileCheck2, FileText, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import type { ProductCertificate } from "@/types/catalog";
import { Button, buttonVariants } from "@/components/ui/button";

export interface ProductCertificateTriggerProps {
  certificate: ProductCertificate;
  productName: string;
  variant?: "pill" | "button" | "card";
  className?: string;
}

export function ProductCertificateTrigger({
  certificate,
  productName,
  variant = "pill",
  className,
}: ProductCertificateTriggerProps) {
  const [open, setOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const label = certificate.label?.trim() || "Product Certificate";
  const isImageCertificate = certificate.resourceType === "image";

  const handleClose = useCallback(() => {
    setOpen(false);
    queueMicrotask(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        handleClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, handleClose]);

  if (!isImageCertificate) {
    if (variant === "card") {
      return (
        <a
          href={certificate.url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/25 hover:bg-secondary/40",
            className
          )}
        >
          <span className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
              <FileText aria-hidden="true" className="size-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground">
                {label}
              </span>
              <span className="block text-xs text-muted-foreground">
                Open attached document in new tab
              </span>
            </span>
          </span>
          <ExternalLink
            aria-hidden="true"
            className="size-4 shrink-0 text-muted-foreground"
          />
        </a>
      );
    }

    return (
      <a
        href={certificate.url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          variant === "pill"
            ? "inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/70"
            : buttonVariants({ variant: "outline", size: "lg" }),
          className
        )}
      >
        <FileCheck2 aria-hidden="true" className="size-3.5 text-accent" />
        <span>{variant === "pill" ? label : `View ${label}`}</span>
        <ExternalLink aria-hidden="true" className="size-3 text-muted-foreground" />
      </a>
    );
  }

  return (
    <>
      {variant === "card" ? (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            "group flex w-full items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-foreground/25 hover:bg-secondary/40",
            className
          )}
        >
          <span className="flex items-center gap-3.5">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-white">
              <Image
                src={certificate.url}
                alt={`${label} preview for ${productName}`}
                fill
                loading="lazy"
                unoptimized={!isNextOptimizedImageUrl(certificate.url)}
                sizes="56px"
                className="object-contain p-1"
              />
            </span>
            <span>
              <span className="block text-sm font-semibold text-foreground group-hover:text-accent">
                {label}
              </span>
              <span className="block text-xs text-muted-foreground">
                Click to inspect full certificate image
              </span>
            </span>
          </span>
          <span className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-border bg-surface-subtle px-3 text-xs font-medium text-foreground">
            Inspect
          </span>
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            variant === "pill"
              ? "inline-flex min-h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-foreground/25 hover:bg-secondary/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              : buttonVariants({ variant: "outline", size: "lg" }),
            className
          )}
        >
          <FileCheck2 aria-hidden="true" className="size-4 text-accent" />
          <span>{variant === "pill" ? label : `Inspect ${label}`}</span>
        </button>
      )}

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="certificate-dialog-title"
        >
          <div
            aria-hidden="true"
            onClick={handleClose}
            className="animate-in fade-in-0 duration-150 fixed inset-0 bg-primary/65 backdrop-blur-xs"
          />

          <div className="animate-in fade-in-0 zoom-in-95 duration-150 relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
              <div className="min-w-0">
                <h2
                  id="certificate-dialog-title"
                  className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg"
                >
                  {label}
                </h2>
                <p className="truncate text-xs text-muted-foreground">
                  {productName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={certificate.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <span>Open Original</span>
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                </a>
                <Button
                  ref={closeButtonRef}
                  type="button"
                  variant="ghost"
                  size="icon-touch"
                  onClick={handleClose}
                  aria-label="Close certificate preview"
                >
                  <X aria-hidden="true" className="size-5" />
                </Button>
              </div>
            </div>

            <div className="relative flex-1 overflow-auto bg-surface-warm/60 p-4 sm:p-6">
              <div className="relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-xl border border-border bg-white">
                <Image
                  src={certificate.url}
                  alt={`${label} for ${productName}`}
                  fill
                  unoptimized={!isNextOptimizedImageUrl(certificate.url)}
                  sizes="(max-width: 768px) 92vw, 600px"
                  className="object-contain p-3"
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
