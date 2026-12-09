"use client";

import { useState } from "react";
import Image from "next/image";
import { ExternalLink, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { isNextOptimizedImageUrl } from "@/lib/homepage";
import type { ProductCertificate } from "@/types/catalog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface ProductCertificateTriggerProps {
  certificate: ProductCertificate;
  productName: string;
  className?: string;
}

export function ProductCertificateTrigger({
  certificate,
  productName,
  className,
}: ProductCertificateTriggerProps) {
  const [open, setOpen] = useState(false);

  const label = certificate.label?.trim() || "Product Certificate";
  const isImageCertificate = certificate.resourceType === "image";

  if (!isImageCertificate) {
    return (
      <a
        href={certificate.url}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "group flex items-center justify-between gap-4 rounded-2xl border border-accent/25 bg-card p-4 transition-colors duration-200 hover:border-accent/50 hover:shadow-sm",
          className
        )}
      >
        <span className="flex items-center gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <FileText aria-hidden="true" className="size-5" />
          </span>
          <span>
            <span className="block text-sm font-semibold text-foreground group-hover:text-accent">
              {label}
            </span>
            <span className="block text-xs text-muted-foreground">
              Open attached authenticity document
            </span>
          </span>
        </span>
        <ExternalLink
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
        />
      </a>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "group flex w-full items-center justify-between gap-4 rounded-2xl border border-accent/25 bg-card p-4 text-left transition-colors duration-200 hover:border-accent/50 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
          className
        )}
      >
        <span className="flex items-center gap-3.5">
          <span className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-border bg-white">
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
        <span className="inline-flex min-h-9 shrink-0 items-center rounded-lg border border-border bg-surface-subtle px-3 text-xs font-medium text-foreground transition-colors group-hover:border-accent/40 group-hover:text-accent">
          Inspect
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="border-b border-border px-5 py-4 pr-12">
            <div className="min-w-0 space-y-0.5">
              <DialogTitle className="truncate text-base font-semibold text-foreground sm:text-lg">
                {label}
              </DialogTitle>
              <DialogDescription className="truncate text-xs text-muted-foreground">
                {productName}
              </DialogDescription>
            </div>
          </DialogHeader>

          <div className="overflow-auto bg-surface-warm/50 p-4 sm:p-6">
            <div className="relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-xl border border-border bg-white shadow-sm">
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
        </DialogContent>
      </Dialog>
    </>
  );
}
