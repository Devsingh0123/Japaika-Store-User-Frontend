"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ProductListItem } from "@/types/catalog";
import { ProductCard } from "@/components/catalog/product-card";

export interface ProductShelfProps {
  products: ProductListItem[];
  label?: string;
}

export function ProductShelf({
  products,
  label = "Product shelf",
}: ProductShelfProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(products.length > 1);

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

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      className="relative"
    >
      {/* Desktop Controls */}
      <div className="mb-4 hidden items-center justify-end gap-2 md:flex">
        <button
          type="button"
          onClick={() => scrollByViewport(-1)}
          disabled={!canScrollPrev}
          aria-label={`Previous ${label.toLowerCase()}`}
          className={cn(
            "inline-flex size-11 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
            canScrollPrev
              ? "hover:border-foreground/25 hover:bg-secondary/70"
              : "opacity-40"
          )}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => scrollByViewport(1)}
          disabled={!canScrollNext}
          aria-label={`Next ${label.toLowerCase()}`}
          className={cn(
            "inline-flex size-11 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35",
            canScrollNext
              ? "hover:border-foreground/25 hover:bg-secondary/70"
              : "opacity-40"
          )}
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>

      {/* Snap-Scroll Track (1.25-card mobile peek hint for intuitive swipe) */}
      <div
        ref={trackRef}
        tabIndex={0}
        aria-label={`${label} items`}
        className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/35 sm:gap-6"
      >
        {products.map((product) => (
          <div
            key={product.id}
            className="w-[72vw] shrink-0 snap-start sm:w-[44vw] md:w-[31vw] lg:w-[272px] xl:w-[300px] 2xl:w-[320px]"
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    </div>
  );
}
