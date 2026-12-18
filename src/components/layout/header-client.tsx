"use client";

import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  Heart,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { formatBadgeCount } from "@/lib/format";
import {
  buildLoginHref,
  getCustomerInitials,
} from "@/lib/auth-helpers";
import {
  DEFAULT_COUNTRY,
  localizePath,
  stripCountryPrefix,
  type MarketCountry,
} from "@/lib/market";
import type { CategoryItem } from "@/types/catalog";
import { useAuthSession, useLogoutMutation } from "@/hooks/use-auth";
import { useCartBadge } from "@/hooks/use-cart";
import { useWishlistBadge } from "@/hooks/use-wishlist";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  closeAllShellOverlays,
  closeSearchPanel,
  openMobileNav,
  toggleSearchPanel,
} from "@/store/slices/ui.slice";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandLogo } from "@/components/layout/brand-logo";
import { CountrySelector } from "@/components/layout/country-selector";
import { MobileNavDrawer } from "@/components/layout/mobile-nav-drawer";

export interface HeaderClientProps {
  categories: CategoryItem[];
  country?: MarketCountry;
}

const subscribeNoop = () => () => {};

export function HeaderClient({
  categories,
  country = DEFAULT_COUNTRY,
}: HeaderClientProps) {
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, status: authStatus } = useAuthSession();
  const logoutMutation = useLogoutMutation();
  const {
    itemCount: cartCount,
    isHydrated: isCartHydrated,
    isDrawerOpen: cartDrawerOpen,
    openDrawer: handleOpenCartDrawer,
  } = useCartBadge(country);
  const { itemCount: wishlistCount, isHydrated: isWishlistHydrated } =
    useWishlistBadge(country);
  const mobileMenuOpen = useAppSelector((state) => state.ui.mobileNavOpen);
  const searchOpen = useAppSelector((state) => state.ui.searchPanelOpen);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [dropdownAlign, setDropdownAlign] = useState<"left" | "right">("left");
  const [isScrolled, setIsScrolled] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navContainerRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const strippedPathname = stripCountryPrefix(pathname);
  const searchQueryString = searchParams.toString();
  const currentPathWithQuery = searchQueryString
    ? `${pathname}?${searchQueryString}`
    : pathname;
  const loginHref = buildLoginHref(currentPathWithQuery, country);
  const searchBasePath = localizePath("/search", country);

  const displayCartCount = isHydrated && isCartHydrated ? cartCount : 0;
  const formattedCartCount = formatBadgeCount(displayCartCount);
  const cartAriaLabel =
    displayCartCount > 0
      ? `Shopping cart with ${displayCartCount} ${displayCartCount === 1 ? "item" : "items"}`
      : "Shopping cart";

  const displayWishlistCount =
    isHydrated && isWishlistHydrated ? wishlistCount : 0;
  const formattedWishlistCount = formatBadgeCount(displayWishlistCount);
  const wishlistAriaLabel =
    displayWishlistCount > 0
      ? `Wishlist with ${displayWishlistCount} saved ${displayWishlistCount === 1 ? "item" : "items"}`
      : "Wishlist";

  const handleOpenMobileMenu = useCallback(() => {
    dispatch(openMobileNav());
  }, [dispatch]);

  const handleToggleSearch = useCallback(() => {
    dispatch(toggleSearchPanel());
  }, [dispatch]);

  const handleSearchSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const query = String(formData.get("q") ?? "").trim();
      dispatch(closeSearchPanel());
      router.push(
        query
          ? `${searchBasePath}?q=${encodeURIComponent(query)}`
          : searchBasePath
      );
    },
    [dispatch, router, searchBasePath]
  );

  useEffect(() => {
    const el = headerRef.current;
    if (!el) {
      return;
    }

    const syncHeight = () => {
      const nextHeight = Math.ceil(el.getBoundingClientRect().height);
      if (nextHeight > 0) {
        document.documentElement.style.setProperty(
          "--site-header-height",
          `${nextHeight}px`
        );
      }
    };

    syncHeight();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", syncHeight, { passive: true });
      return () => window.removeEventListener("resize", syncHeight);
    }

    const observer = new ResizeObserver(syncHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
        dispatch(closeAllShellOverlays());
        setAccountMenuOpen(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        navContainerRef.current &&
        !navContainerRef.current.contains(target)
      ) {
        setOpenDropdownId(null);
      }
      if (accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setAccountMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dispatch]);

  const handleHeaderSignOut = useCallback(async () => {
    setAccountMenuOpen(false);
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // onSettled clears local session cleanly
    }
    if (strippedPathname.startsWith("/account")) {
      router.replace(localizePath("/login?loggedOut=1", country));
    }
    router.refresh();
  }, [logoutMutation, strippedPathname, country, router]);

  const openCategoryDropdown = useCallback(
    (categoryId: string, anchorEl: HTMLElement | null) => {
      if (anchorEl && typeof window !== "undefined") {
        const rect = anchorEl.getBoundingClientRect();
        setDropdownAlign(
          rect.left + 240 > window.innerWidth - 16 ? "right" : "left"
        );
      } else {
        setDropdownAlign("left");
      }
      setOpenDropdownId(categoryId);
    },
    []
  );

  return (
    <>
      <header
        ref={headerRef}
        className={cn(
          "sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm transition-shadow duration-200",
          isScrolled && "shadow-[0_4px_20px_-8px_rgba(26,35,50,0.12)]"
        )}
      >
        <Container>
          <div className="flex min-h-16 items-center justify-between gap-3 py-2 lg:min-h-[74px] lg:py-2.5">
            {/* Mobile Left: Hamburger Menu */}
            <div className="flex shrink-0 items-center lg:hidden">
              <Button
                type="button"
                variant="ghost"
                size="icon-touch"
                onClick={handleOpenMobileMenu}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
              >
                <Menu aria-hidden="true" className="size-5" />
              </Button>
            </div>

            {/* Official Japaika Brand Logo */}
            <div className="flex shrink-0 items-center">
              <BrandLogo size="md" preload href={localizePath("/", country)} />
            </div>

            {/* Desktop Center Navigation (wraps gracefully for unlimited categories) */}
            <div
              ref={navContainerRef}
              className="hidden min-w-0 flex-1 items-center justify-center px-2 lg:flex"
            >
              <nav
                aria-label="Main navigation"
                className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1"
              >
                <Link
                  href={localizePath("/products", country)}
                  aria-current={strippedPathname === "/products" ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors hover:bg-secondary/80 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                    strippedPathname === "/products"
                      ? "text-accent"
                      : "text-foreground/90"
                  )}
                >
                  All Products
                </Link>

                {categories.length > 0 ? (
                  categories.map((category) => {
                    const hasSubcategories = category.subcategories.length > 0;
                    const isActive =
                      strippedPathname === `/categories/${category.slug}` ||
                      category.subcategories.some(
                        (sub) => strippedPathname === `/categories/${sub.slug}`
                      );
                    const isDropdownOpen = openDropdownId === category.id;

                    if (!hasSubcategories) {
                      return (
                        <Link
                          key={category.id}
                          href={localizePath(`/categories/${category.slug}`, country)}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "inline-flex h-9 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium transition-colors hover:bg-secondary/80 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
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
                        onMouseEnter={(event) =>
                          openCategoryDropdown(category.id, event.currentTarget)
                        }
                        onMouseLeave={() => setOpenDropdownId(null)}
                      >
                        <div className="flex items-center">
                          <Link
                            href={localizePath(`/categories/${category.slug}`, country)}
                            aria-current={isActive ? "page" : undefined}
                            onClick={() => setOpenDropdownId(null)}
                            className={cn(
                              "inline-flex h-9 items-center whitespace-nowrap rounded-l-md pl-3 pr-1 text-sm font-medium transition-colors hover:bg-secondary/80 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                              isActive ? "text-accent" : "text-foreground/90"
                            )}
                          >
                            {category.name}
                          </Link>
                          <button
                            type="button"
                            onClick={(event) => {
                              if (openDropdownId === category.id) {
                                setOpenDropdownId(null);
                              } else {
                                openCategoryDropdown(
                                  category.id,
                                  event.currentTarget.parentElement
                                );
                              }
                            }}
                            aria-expanded={isDropdownOpen}
                            aria-controls={`desktop-menu-${category.id}`}
                            aria-label={`${category.name} subcategories`}
                            className="inline-flex h-9 items-center rounded-r-md pr-2.5 pl-1 text-muted-foreground transition-colors hover:bg-secondary/80 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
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
                              initial={{ opacity: 0, y: -4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -4 }}
                              transition={{ duration: 0.14, ease: "easeOut" }}
                              className={cn(
                                "absolute top-full z-50 min-w-56 pt-1.5",
                                dropdownAlign === "right" ? "right-0" : "left-0"
                              )}
                            >
                              <div className="max-h-[70vh] overflow-y-auto rounded-xl border border-border bg-popover p-2 shadow-lg">
                                <Link
                                  href={localizePath(`/categories/${category.slug}`, country)}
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
                                        href={localizePath(`/categories/${sub.slug}`, country)}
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
                    href={localizePath("/#japaika-standard", country)}
                    className="inline-flex h-9 items-center whitespace-nowrap rounded-md px-3 text-sm font-medium text-foreground/90 transition-colors hover:bg-secondary/80 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  >
                    Our Standards
                  </Link>
                )}
              </nav>
            </div>

            {/* Right Utility Controls (Cart stays visible on both mobile and desktop) */}
            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <CountrySelector country={country} variant="header" />

              <Button
                type="button"
                variant="ghost"
                size="icon-touch"
                onClick={handleToggleSearch}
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
                href={localizePath("/wishlist", country)}
                aria-label={wishlistAriaLabel}
                className={cn(
                  "relative hidden size-11 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:inline-flex",
                  strippedPathname === "/wishlist" && "text-accent"
                )}
              >
                <Heart aria-hidden="true" className="size-5" />
                <span aria-live="polite" aria-atomic="true" className="sr-only">
                  {wishlistAriaLabel}
                </span>
                {formattedWishlistCount ? (
                  <motion.span
                    key={formattedWishlistCount}
                    initial={{ scale: 0.75, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground tabular-nums"
                  >
                    {formattedWishlistCount}
                  </motion.span>
                ) : null}
              </Link>

              {isHydrated && authStatus === "authenticated" && user ? (
                <div ref={accountMenuRef} className="relative hidden lg:block">
                  <button
                    type="button"
                    onClick={() => setAccountMenuOpen((prev) => !prev)}
                    aria-expanded={accountMenuOpen}
                    aria-controls="header-account-menu"
                    aria-label={`Account menu (${user.email})`}
                    title={user.email}
                    className={cn(
                      "inline-flex size-11 items-center justify-center rounded-lg transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
                      (strippedPathname === "/account" || accountMenuOpen) &&
                        "bg-secondary/70"
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-8 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold tracking-wide text-accent-soft-foreground transition-shadow",
                        (strippedPathname === "/account" || accountMenuOpen) &&
                          "ring-2 ring-accent/45"
                      )}
                    >
                      {getCustomerInitials(user)}
                    </span>
                  </button>

                  <AnimatePresence>
                    {accountMenuOpen ? (
                      <motion.div
                        id="header-account-menu"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.14, ease: "easeOut" }}
                        className="absolute right-0 top-full z-50 mt-1.5 w-64 rounded-xl border border-border bg-popover p-2 shadow-lg"
                      >
                      <div className="border-b border-border/80 px-3 py-2.5">
                        {user.fullName?.trim() ? (
                          <>
                            <p className="truncate text-sm font-medium text-foreground">
                              {user.fullName.trim()}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {user.email}
                            </p>
                          </>
                        ) : (
                          <p className="truncate text-sm font-medium text-foreground">
                            {user.email}
                          </p>
                        )}
                        {user.isEmailVerified ? (
                          <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-success">
                            <CheckCircle2
                              aria-hidden="true"
                              className="size-3"
                            />
                            <span>Verified Email</span>
                          </span>
                        ) : null}
                      </div>

                      <div className="pt-1.5 space-y-0.5">
                        <Link
                          href={localizePath("/account", country)}
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary hover:text-accent"
                        >
                          <User aria-hidden="true" className="size-4" />
                          <span>My Account</span>
                        </Link>
                        <Link
                          href={localizePath("/account?tab=orders", country)}
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary hover:text-accent"
                        >
                          <Package aria-hidden="true" className="size-4" />
                          <span>My Orders</span>
                        </Link>
                        <Link
                          href={localizePath("/account?tab=addresses", country)}
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary hover:text-accent"
                        >
                          <MapPin aria-hidden="true" className="size-4" />
                          <span>Saved Addresses</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => void handleHeaderSignOut()}
                          className="flex min-h-10 w-full items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-secondary hover:text-destructive"
                        >
                          <LogOut aria-hidden="true" className="size-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              ) : (
                <Link
                  href={loginHref}
                  aria-label="Sign in to your account"
                  className={cn(
                    "hidden h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 lg:inline-flex",
                    strippedPathname === "/login" && "text-accent"
                  )}
                >
                  <User aria-hidden="true" className="size-4" />
                  <span>Sign In</span>
                </Link>
              )}

              <button
                type="button"
                onClick={() => {
                  setOpenDropdownId(null);
                  setAccountMenuOpen(false);
                  handleOpenCartDrawer();
                }}
                aria-label={cartAriaLabel}
                aria-haspopup="dialog"
                aria-expanded={cartDrawerOpen}
                className="relative inline-flex size-11 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
              >
                <ShoppingBag aria-hidden="true" className="size-5" />
                <span aria-live="polite" aria-atomic="true" className="sr-only">
                  {cartAriaLabel}
                </span>
                {formattedCartCount ? (
                  <motion.span
                    key={formattedCartCount}
                    initial={{ scale: 0.75, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.16, ease: "easeOut" }}
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 flex min-w-4.5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-4 text-accent-foreground tabular-nums"
                  >
                    {formattedCartCount}
                  </motion.span>
                ) : null}
              </button>
            </div>
          </div>
        </Container>

        {/* Expandable GET Search Panel */}
        <AnimatePresence initial={false}>
          {searchOpen ? (
            <motion.div
              id="header-search-panel"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="border-t border-border bg-card"
            >
              <Container className="py-3.5">
                <form
                  method="get"
                  action={searchBasePath}
                  role="search"
                  onSubmit={handleSearchSubmit}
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
        categories={categories}
        country={country}
        loginHref={loginHref}
      />
    </>
  );
}
