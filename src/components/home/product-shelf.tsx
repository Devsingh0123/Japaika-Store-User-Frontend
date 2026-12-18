"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProductListItem } from "@/types/catalog";
import { ProductCard } from "@/components/catalog/product-card";

export interface ProductShelfProps {
  products: ProductListItem[];
  heading?: string;
  headingId?: string;
  label?: string;
}

export function ProductShelf({
  products,
  heading,
  headingId,
  label = "Product shelf",
}: ProductShelfProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const updateScrollBounds = useCallback(() => {
    const el = trackRef.current;
    if (!el) {
      return;
    }

    const maxScrollLeft = el.scrollWidth - el.clientWidth;
    setCanScrollPrev(el.scrollLeft > 4);
    setCanScrollNext(maxScrollLeft - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    updateScrollBounds();
    const el = trackRef.current;
    if (!el) {
      return;
    }

    el.addEventListener("scroll", updateScrollBounds, { passive: true });
    window.addEventListener("resize", updateScrollBounds, { passive: true });

    return () => {
      el.removeEventListener("scroll", updateScrollBounds);
      window.removeEventListener("resize", updateScrollBounds);
    };
  }, [updateScrollBounds, products.length]);

  const scrollByViewport = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) {
      return;
    }
    const delta = Math.max(260, Math.round(el.clientWidth * 0.8)) * direction;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  const isScrollable = canScrollPrev || canScrollNext;

  const controls = (
    <div
      aria-hidden={!isScrollable || undefined}
      className={cn(
        "hidden shrink-0 items-center gap-1.5 md:flex",
        !isScrollable && "invisible pointer-events-none"
      )}
    >
      <button
        type="button"
        onClick={() => scrollByViewport(-1)}
        disabled={!canScrollPrev}
        tabIndex={isScrollable ? undefined : -1}
        aria-label={`Previous ${label.toLowerCase()}`}
        className={cn(
          "inline-flex size-9 items-center justify-center rounded-full border border-border/75 bg-transparent text-foreground transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
          canScrollPrev
            ? "hover:border-foreground/30 hover:bg-surface-subtle"
            : "opacity-30"
        )}
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>
      <button
        type="button"
        onClick={() => scrollByViewport(1)}
        disabled={!canScrollNext}
        tabIndex={isScrollable ? undefined : -1}
        aria-label={`Next ${label.toLowerCase()}`}
        className={cn(
          "inline-flex size-9 items-center justify-center rounded-full border border-border/75 bg-transparent text-foreground transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
          canScrollNext
            ? "hover:border-foreground/30 hover:bg-surface-subtle"
            : "opacity-30"
        )}
      >
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </div>
  );

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className="relative"
    >
      {heading ? (
        <div className="mb-7 flex min-h-9 items-center justify-between gap-4 lg:mb-9">
          <h2
            id={headingId}
            className="font-editorial text-[2rem] leading-[1.08] tracking-[-0.015em] text-foreground sm:text-[2.4rem]"
          >
            {heading}
          </h2>
          {controls}
        </div>
      ) : (
        <div className="mb-3 hidden min-h-9 items-center justify-end md:flex">
          {controls}
        </div>
      )}

      {/* Uniform-Scale Snap-Scroll Rail (matches 4-column desktop grid widths & equal card heights) */}
      <div
        ref={trackRef}
        tabIndex={0}
        aria-label={`${label} items`}
        className="no-scrollbar flex items-stretch snap-x snap-mandatory gap-4 overflow-x-auto pb-2 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35 sm:gap-5 lg:gap-6"
      >
        {products.map((product) => (
          <div
            key={product.id}
            className="flex w-[68%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2.2)] md:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-4.5rem)/4)]"
          >
            <ProductCard product={product} className="h-full w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
