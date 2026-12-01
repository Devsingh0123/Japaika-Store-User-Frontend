"use client";

import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronDown,
  Gem,
  Heart,
  LogOut,
  MapPin,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { getCustomerInitials } from "@/lib/auth-helpers";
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
import { formatBadgeCount } from "@/lib/format";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { closeMobileNav } from "@/store/slices/ui.slice";
import { BrandLogo } from "@/components/layout/brand-logo";
import { CountrySelector } from "@/components/layout/country-selector";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

export interface MobileNavDrawerProps {
  categories: CategoryItem[];
  country?: MarketCountry;
  loginHref?: string;
}

export function MobileNavDrawer({
  categories,
  country = DEFAULT_COUNTRY,
  loginHref,
}: MobileNavDrawerProps) {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((state) => state.ui.mobileNavOpen);
  const { user, status: authStatus } = useAuthSession();
  const logoutMutation = useLogoutMutation();
  const {
    itemCount: cartCount,
    isHydrated: isCartHydrated,
    openDrawer: handleOpenCartDrawer,
  } = useCartBadge(country);
  const formattedCartCount = isCartHydrated ? formatBadgeCount(cartCount) : "";
  const { itemCount: wishlistCount, isHydrated: isWishlistHydrated } =
    useWishlistBadge(country);
  const formattedWishlistCount = isWishlistHydrated
    ? formatBadgeCount(wishlistCount)
    : "";
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(
    null
  );
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const onClose = useCallback(() => {
    setProfileMenuOpen(false);
    dispatch(closeMobileNav());
  }, [dispatch]);

  const resolvedLoginHref = loginHref ?? localizePath("/login", country);
  const searchBasePath = localizePath("/search", country);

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

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const query = String(formData.get("q") ?? "").trim();
    onClose();
    router.push(
      query ? `${searchBasePath}?q=${encodeURIComponent(query)}` : searchBasePath
    );
  };

  const handleDrawerSignOut = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // onSettled clears local session cleanly
    }
    onClose();
    if (stripCountryPrefix(pathname).startsWith("/account")) {
      router.replace(localizePath("/login?loggedOut=1", country));
    }
    router.refresh();
  };

  return (
    <AnimatePresence>
      {isOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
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
              <BrandLogo size="sm" href={localizePath("/", country)} />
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
                action={searchBasePath}
                role="search"
                onSubmit={handleSearchSubmit}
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

              <CountrySelector
                country={country}
                variant="drawer"
                onSelect={onClose}
              />

              <nav aria-label="Store categories" className="space-y-1">
                <p className="px-2 pb-1.5 text-xs font-semibold text-muted-foreground">
                  Browse Store
                </p>

                <Link
                  href={localizePath("/products", country)}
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
                        href={localizePath(`/categories/${category.slug}`, country)}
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
                          href={localizePath(`/categories/${category.slug}`, country)}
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

                      {isExpanded ? (
                        <div
                          id={`mobile-subcat-${category.id}`}
                          className="ml-4 space-y-0.5 border-l border-border py-1 pl-3"
                        >
                          {category.subcategories.map((sub) => (
                            <Link
                              key={sub.id}
                              href={localizePath(`/categories/${sub.slug}`, country)}
                              onClick={onClose}
                              className="flex min-h-11 items-center rounded-md px-2.5 text-sm text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground"
                            >
                              {sub.name}
                            </Link>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </nav>

              <Separator className="my-5" />

              <div className="space-y-1">
                <button
                  type="button"
                  onClick={handleOpenCartDrawer}
                  className="flex min-h-11 w-full items-center justify-between gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <span className="flex items-center gap-2.5">
                    <ShoppingBag
                      aria-hidden="true"
                      className="size-4 text-accent"
                    />
                    <span>Shopping Cart</span>
                  </span>
                  {formattedCartCount ? (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground tabular-nums">
                      {formattedCartCount}
                    </span>
                  ) : null}
                </button>
                <Link
                  href={localizePath("/wishlist", country)}
                  onClick={onClose}
                  className="flex min-h-11 items-center justify-between gap-2.5 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <span className="flex items-center gap-2.5">
                    <Heart
                      aria-hidden="true"
                      className="size-4 text-muted-foreground"
                    />
                    <span>Saved Wishlist</span>
                  </span>
                  {formattedWishlistCount ? (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground tabular-nums">
                      {formattedWishlistCount}
                    </span>
                  ) : null}
                </Link>
                <Link
                  href={localizePath("/#japaika-standard", country)}
                  onClick={onClose}
                  className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <Gem aria-hidden="true" className="size-4 text-accent" />
                  The Japaika Standard
                </Link>
              </div>

              <Separator className="my-5" />

              {authStatus === "authenticated" && user ? (
                <div className="rounded-xl border border-border bg-card">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((open) => !open)}
                    aria-expanded={profileMenuOpen}
                    aria-controls="mobile-account-menu"
                    className="flex min-h-14 w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors hover:bg-secondary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-soft-foreground">
                      {getCustomerInitials(user)}
                    </span>
                    <div className="min-w-0 flex-1">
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
                    </div>
                    {user.isEmailVerified ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[10px] font-medium text-success">
                        <CheckCircle2 aria-hidden="true" className="size-3" />
                        <span>Verified</span>
                      </span>
                    ) : null}
                    <ChevronDown
                      aria-hidden="true"
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                        profileMenuOpen && "rotate-180"
                      )}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {profileMenuOpen ? (
                      <motion.div
                        id="mobile-account-menu"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        className="overflow-hidden border-t border-border/80"
                      >
                        <div className="space-y-0.5 p-2">
                          <Link
                            href={localizePath("/account", country)}
                            onClick={onClose}
                            className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary hover:text-accent"
                          >
                            <User aria-hidden="true" className="size-4" />
                            <span>My Account</span>
                          </Link>
                          <Link
                            href={localizePath("/account?tab=orders", country)}
                            onClick={onClose}
                            className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary hover:text-accent"
                          >
                            <Package aria-hidden="true" className="size-4" />
                            <span>My Orders</span>
                          </Link>
                          <Link
                            href={localizePath(
                              "/account?tab=addresses",
                              country
                            )}
                            onClick={onClose}
                            className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary hover:text-accent"
                          >
                            <MapPin aria-hidden="true" className="size-4" />
                            <span>Saved Addresses</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleDrawerSignOut()}
                            className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium text-foreground transition-colors hover:bg-destructive-soft hover:text-destructive"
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
                  href={resolvedLoginHref}
                  onClick={onClose}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium text-foreground transition-colors hover:border-foreground/20 hover:bg-secondary/60"
                >
                  <span className="flex items-center gap-2.5">
                    <User
                      aria-hidden="true"
                      className="size-4 shrink-0 text-accent"
                    />
                    Sign In
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    Email OTP
                  </span>
                </Link>
              )}
            </div>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
