"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  Gem,
  Heart,
  Search,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/lib/site";
import type { CategoryItem } from "@/types/catalog";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

export interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  categories: CategoryItem[];
}

export function MobileNavDrawer({
  isOpen,
  onClose,
  categories,
}: MobileNavDrawerProps) {
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(
    null
  );
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const toggleCategory = (categoryId: string) => {
    setExpandedCategoryId((current) =>
      current === categoryId ? null : categoryId
    );
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            aria-hidden="true"
            onClick={onClose}
            className="fixed inset-0 bg-primary/40 backdrop-blur-[1px]"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-y-0 left-0 flex w-[85vw] max-w-sm flex-col bg-background shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <BrandLogo size="sm" />
              <Button
                ref={closeButtonRef}
                type="button"
                variant="ghost"
                size="icon-touch"
                onClick={onClose}
                aria-label="Close navigation menu"
              >
                <X aria-hidden="true" className="size-5" />
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <form
                method="get"
                action="/search"
                role="search"
                onSubmit={onClose}
                className="mb-5"
              >
                <label htmlFor="mobile-drawer-search" className="sr-only">
                  Search gemstones, Rudraksha, and sacred items
                </label>
                <div className="relative flex items-center">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 size-4 text-muted-foreground"
                  />
                  <Input
                    id="mobile-drawer-search"
                    name="q"
                    type="search"
                    placeholder="Search gemstones, Rudraksha..."
                    className="pl-10 pr-4"
                  />
                </div>
              </form>

              <Link
                href="/login"
                onClick={onClose}
                className="mb-5 flex min-h-11 items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-foreground/20 hover:bg-secondary/60"
              >
                <span className="flex items-center gap-2.5">
                  <User aria-hidden="true" className="size-4 shrink-0 text-accent" />
                  Sign In / Register
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  Email OTP
                </span>
              </Link>

              <nav aria-label="Store categories" className="space-y-1">
                <p className="px-2 pb-1.5 text-xs font-semibold text-muted-foreground">
                  Browse Store
                </p>

                <Link
                  href="/products"
                  onClick={onClose}
                  className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  All Products
                </Link>

                {categories.map((category) => {
                  const hasSubcategories = category.subcategories.length > 0;
                  const isExpanded = expandedCategoryId === category.id;

                  if (!hasSubcategories) {
                    return (
                      <Link
                        key={category.id}
                        href={`/categories/${category.slug}`}
                        onClick={onClose}
                        className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                      >
                        {category.name}
                      </Link>
                    );
                  }

                  return (
                    <div key={category.id} className="rounded-lg">
                      <div className="flex items-center justify-between">
                        <Link
                          href={`/categories/${category.slug}`}
                          onClick={onClose}
                          className="flex min-h-11 flex-1 items-center rounded-l-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                        >
                          {category.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleCategory(category.id)}
                          aria-expanded={isExpanded}
                          aria-controls={`mobile-subcat-${category.id}`}
                          aria-label={`Toggle ${category.name} subcategories`}
                          className="flex size-11 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                        >
                          <ChevronDown
                            aria-hidden="true"
                            className={cn(
                              "size-4 transition-transform duration-200",
                              isExpanded && "rotate-180"
                            )}
                          />
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {isExpanded ? (
                          <motion.div
                            id={`mobile-subcat-${category.id}`}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="ml-4 space-y-0.5 border-l border-border py-1 pl-3">
                              {category.subcategories.map((sub) => (
                                <Link
                                  key={sub.id}
                                  href={`/categories/${sub.slug}`}
                                  onClick={onClose}
                                  className="flex min-h-11 items-center rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"
                                >
                                  {sub.name}
                                </Link>
                              ))}
                            </div>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </nav>

              <Separator className="my-5" />

              <div className="space-y-1">
                <Link
                  href="/wishlist"
                  onClick={onClose}
                  className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <Heart aria-hidden="true" className="size-4 text-muted-foreground" />
                  Saved Wishlist
                </Link>
                <Link
                  href="/#japaika-standard"
                  onClick={onClose}
                  className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <Gem
                    aria-hidden="true"
                    className="size-4 text-accent"
                  />
                  The Japaika Standard
                </Link>
              </div>

              <Separator className="my-5" />

              <div className="px-2 text-xs leading-relaxed text-muted-foreground">
                <p className="font-medium text-foreground">Customer Care</p>
                <a
                  href={`mailto:${siteConfig.supportEmail}`}
                  className="mt-1 inline-flex min-h-9 items-center font-medium text-foreground underline-offset-4 hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  {siteConfig.supportEmail}
                </a>
                <p className="mt-0.5">{siteConfig.supportHours}</p>
              </div>
            </div>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
