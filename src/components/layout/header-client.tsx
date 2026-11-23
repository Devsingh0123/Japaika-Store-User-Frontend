"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatBadgeCount } from "@/lib/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  closeMobileMenu,
  closeSearch,
  openMobileMenu,
  toggleSearch,
} from "@/store/slices/ui.slice";
import type { CategoryItem } from "@/types/catalog";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandLogo } from "@/components/layout/brand-logo";
import { MobileNavDrawer } from "@/components/layout/mobile-nav-drawer";

export interface HeaderClientProps {
  categories: CategoryItem[];
  cartCount?: number;
}

const MAX_DESKTOP_CATEGORIES = 6;

export function HeaderClient({
  categories,
  cartCount = 0,
}: HeaderClientProps) {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const mobileMenuOpen = useAppSelector((state) => state.ui.mobileMenuOpen);
  const searchOpen = useAppSelector((state) => state.ui.searchOpen);

  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);

  const desktopCategories = categories.slice(0, MAX_DESKTOP_CATEGORIES);
  const formattedCartCount = formatBadgeCount(cartCount);
  const cartAriaLabel =
    cartCount > 0
      ? `Shopping cart with ${cartCount} ${cartCount === 1 ? "item" : "items"}`
      : "Shopping cart";

  const handleCloseMobileMenu = useCallback(() => {
    dispatch(closeMobileMenu());
  }, [dispatch]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 8);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenDropdownId(null);
        dispatch(closeSearch());
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        navContainerRef.current &&
        !navContainerRef.current.contains(event.target as Node)
      ) {
        setOpenDropdownId(null);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dispatch]);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm transition-shadow duration-200",
          isScrolled && "shadow-[0_4px_20px_-8px_rgba(26,35,50,0.12)]"
        )}
      >
        <Container>
          <div className="flex h-16 items-center justify-between gap-3 lg:h-[74px]">
            {/* Mobile Left: Hamburger Menu */}
            <div className="flex items-center lg:hidden">
              <Button
                type="button"
                variant="ghost"
                size="icon-touch"
                onClick={() => dispatch(openMobileMenu())}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
              >
                <Menu aria-hidden="true" className="size-5" />
              </Button>
            </div>

            {/* Official Japaika Brand Logo */}
            <div className="flex shrink-0 items-center">
              <BrandLogo size="md" priority />
            </div>

            {/* Desktop Center Navigation */}
            <div
              ref={navContainerRef}
              className="hidden flex-1 items-center justify-center lg:flex"
            >
              <nav
                aria-label="Main navigation"
                className="flex items-center gap-1"
              >
                <Link
                  href="/products"
                  aria-current={pathname === "/products" ? "page" : undefined}
                  className={cn(
                    "inline-flex h-10 items-center rounded-md px-3 text-sm font-medium transition-colors hover:bg-secondary/80 hover:text-primary",
                    pathname === "/products"
                      ? "text-accent"
                      : "text-foreground/90"
                  )}
                >
                  Shop All
                </Link>

                {desktopCategories.length > 0 ? (
                  desktopCategories.map((category) => {
                    const hasSubcategories = category.subcategories.length > 0;
                    const isActive = pathname === `/categories/${category.slug}`;
                    const isDropdownOpen = openDropdownId === category.id;

                    if (!hasSubcategories) {
                      return (
                        <Link
                          key={category.id}
                          href={`/categories/${category.slug}`}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "inline-flex h-10 items-center rounded-md px-3 text-sm font-medium transition-colors hover:bg-secondary/80 hover:text-primary",
                            isActive ? "text-accent" : "text-foreground/90"
                          )}
                        >
                          {category.name}
                        </Link>
                      );
                    }

                    return (
                      <div
                        key={category.id}
                        className="relative"
                        onMouseEnter={() => setOpenDropdownId(category.id)}
                        onMouseLeave={() => setOpenDropdownId(null)}
                      >
                        <div className="flex items-center">
                          <Link
                            href={`/categories/${category.slug}`}
                            aria-current={isActive ? "page" : undefined}
                            onClick={() => setOpenDropdownId(null)}
                            className={cn(
                              "inline-flex h-10 items-center rounded-l-md pl-3 pr-1 text-sm font-medium transition-colors hover:bg-secondary/80 hover:text-primary",
                              isActive ? "text-accent" : "text-foreground/90"
                            )}
                          >
                            {category.name}
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenDropdownId((curr) =>
                                curr === category.id ? null : category.id
                              )
                            }
                            aria-expanded={isDropdownOpen}
                            aria-controls={`desktop-menu-${category.id}`}
                            aria-label={`${category.name} subcategories`}
                            className="inline-flex h-10 items-center rounded-r-md pr-2.5 pl-1 text-muted-foreground transition-colors hover:bg-secondary/80 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                          >
                            <ChevronDown
                              aria-hidden="true"
                              className={cn(
                                "size-3.5 transition-transform duration-200",
                                isDropdownOpen && "rotate-180"
                              )}
                            />
                          </button>
                        </div>

                        <AnimatePresence>
                          {isDropdownOpen ? (
                            <motion.div
                              id={`desktop-menu-${category.id}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 4 }}
                              transition={{ duration: 0.16 }}
                              className="absolute left-0 top-full z-50 min-w-56 pt-1.5"
                            >
                              <div className="rounded-xl border border-border bg-popover p-2 shadow-lg">
                                <Link
                                  href={`/categories/${category.slug}`}
                                  onClick={() => setOpenDropdownId(null)}
                                  className="block rounded-lg px-3 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent-soft"
                                >
                                  Explore All {category.name}
                                </Link>
                                <div className="my-1 h-px bg-border" />
                                <ul className="space-y-0.5">
                                  {category.subcategories.map((sub) => (
                                    <li key={sub.id}>
                                      <Link
                                        href={`/categories/${sub.slug}`}
                                        onClick={() => setOpenDropdownId(null)}
                                        className="block rounded-lg px-3 py-2 text-sm text-foreground/90 transition-colors hover:bg-secondary hover:text-primary"
                                      >
                                        {sub.name}
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </motion.div>
                          ) : null}
                        </AnimatePresence>
                      </div>
                    );
                  })
                ) : (
                  <Link
                    href="/authenticity"
                    aria-current={
                      pathname === "/authenticity" ? "page" : undefined
                    }
                    className={cn(
                      "inline-flex h-10 items-center rounded-md px-3 text-sm font-medium transition-colors hover:bg-secondary/80 hover:text-primary",
                      pathname === "/authenticity"
                        ? "text-accent"
                        : "text-foreground/90"
                    )}
                  >
                    Authenticity &amp; Certification
                  </Link>
                )}
              </nav>
            </div>

            {/* Right Utility Controls (Cart stays visible on both mobile and desktop) */}
            <div className="flex items-center gap-0.5 sm:gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-touch"
                onClick={() => dispatch(toggleSearch())}
                aria-label={searchOpen ? "Close search" : "Search catalog"}
                aria-expanded={searchOpen}
                aria-controls="header-search-panel"
              >
                {searchOpen ? (
                  <X aria-hidden="true" className="size-5" />
                ) : (
                  <Search aria-hidden="true" className="size-5" />
                )}
              </Button>

              <Link
                href="/wishlist"
                aria-label="Wishlist"
                className="hidden size-11 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:inline-flex"
              >
                <Heart aria-hidden="true" className="size-5" />
              </Link>

              <Link
                href="/login"
                aria-label="Sign in to your account"
                className="hidden h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 lg:inline-flex"
              >
                <User aria-hidden="true" className="size-4" />
                <span>Sign In</span>
              </Link>

              <Link
                href="/cart"
                aria-label={cartAriaLabel}
                className="relative inline-flex size-11 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
              >
                <ShoppingBag aria-hidden="true" className="size-5" />
                <span aria-live="polite" aria-atomic="true" className="sr-only">
                  {cartAriaLabel}
                </span>
                {formattedCartCount ? (
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-4 text-accent-foreground tabular-nums"
                  >
                    {formattedCartCount}
                  </span>
                ) : null}
              </Link>
            </div>
          </div>
        </Container>

        {/* Expandable GET Search Panel */}
        <AnimatePresence initial={false}>
          {searchOpen ? (
            <motion.div
              id="header-search-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden border-t border-border bg-card"
            >
              <Container className="py-3.5">
                <form
                  method="get"
                  action="/search"
                  role="search"
                  className="mx-auto flex max-w-2xl items-center gap-2"
                >
                  <label htmlFor="header-search-input" className="sr-only">
                    Search products
                  </label>
                  <div className="relative flex-1">
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      ref={searchInputRef}
                      id="header-search-input"
                      name="q"
                      type="search"
                      placeholder="Search Yellow Sapphire, Rudraksha, Yantras, or SKU..."
                      className="pl-10"
                    />
                  </div>
                  <Button type="submit" size="lg">
                    Search
                  </Button>
                </form>
              </Container>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        onClose={handleCloseMobileMenu}
        categories={categories}
      />
    </>
  );
}
