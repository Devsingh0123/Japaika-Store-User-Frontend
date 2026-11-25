"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronDown, Globe } from "lucide-react";
import {
  COUNTRY_COOKIE_MAX_AGE_SECONDS,
  COUNTRY_COOKIE_NAME,
  MARKET_LIST,
  getMarketConfig,
  localizePath,
  stripCountryPrefix,
  type MarketCountry,
} from "@/lib/market";
import { cn } from "@/lib/utils";

export interface CountrySelectorProps {
  country: MarketCountry;
  variant: "header" | "drawer";
  onSelect?: () => void;
}

function isCatalogRoute(pathname: string): boolean {
  const stripped = stripCountryPrefix(pathname);
  return (
    stripped === "/products" ||
    stripped.startsWith("/categories/") ||
    stripped === "/search"
  );
}

function writeCountryPreferenceCookie(country: MarketCountry): void {
  if (typeof document === "undefined") {
    return;
  }
  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${COUNTRY_COOKIE_NAME}=${country}; Path=/; Max-Age=${COUNTRY_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax${secureFlag}`;
}

export function CountrySelector({
  country,
  variant,
  onSelect,
}: CountrySelectorProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeMarket = getMarketConfig(country);

  useEffect(() => {
    if (variant !== "header" || !open) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [variant, open]);

  const handleSwitchCountry = (nextCountry: MarketCountry) => {
    setOpen(false);
    onSelect?.();

    if (nextCountry === country) {
      return;
    }

    writeCountryPreferenceCookie(nextCountry);

    const nextPath = localizePath(pathname || "/", nextCountry);
    const params = new URLSearchParams(searchParams.toString());

    // Strip currency-specific price filters and pagination when switching markets on catalog routes
    if (isCatalogRoute(pathname || "/")) {
      params.delete("minPrice");
      params.delete("maxPrice");
      params.delete("page");
    }

    const queryString = params.toString();
    router.push(queryString ? `${nextPath}?${queryString}` : nextPath);
  };

  if (variant === "drawer") {
    return (
      <div className="mb-5 space-y-2">
        <p className="px-1 text-xs font-semibold text-muted-foreground">
          Region &amp; Currency
        </p>
        <div
          role="group"
          aria-label="Select shopping country"
          className="grid grid-cols-2 gap-2"
        >
          {MARKET_LIST.map((market) => {
            const isSelected = market.country === country;
            return (
              <button
                key={market.country}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSwitchCountry(market.country)}
                className={cn(
                  "flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                  isSelected
                    ? "border-accent bg-accent-soft text-accent-soft-foreground"
                    : "border-border bg-card text-foreground hover:border-foreground/25 hover:bg-secondary/60"
                )}
              >
                <span>{market.label}</span>
                <span className="text-muted-foreground">({market.symbol})</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative hidden lg:block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="header-country-menu"
        aria-label={`Shopping region: ${activeMarket.label} (${activeMarket.currency})`}
        className={cn(
          "inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold tracking-wide text-foreground transition-colors hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30",
          open && "bg-secondary/70"
        )}
      >
        <Globe aria-hidden="true" className="size-4 text-accent" />
        <span>{activeMarket.shortLabel}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-3.5 text-muted-foreground transition-transform duration-150",
            open && "rotate-180"
          )}
        />
      </button>

      {open ? (
        <div
          id="header-country-menu"
          role="menu"
          aria-label="Select shopping country"
          className="animate-in fade-in-0 slide-in-from-top-1 duration-150 absolute right-0 top-full z-50 mt-1.5 w-52 rounded-xl border border-border bg-popover p-1.5 shadow-lg"
        >
          {MARKET_LIST.map((market) => {
            const isSelected = market.country === country;
            return (
              <button
                key={market.country}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => handleSwitchCountry(market.country)}
                className={cn(
                  "flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                  isSelected
                    ? "font-semibold text-primary"
                    : "font-medium text-foreground/85"
                )}
              >
                <span className="flex items-center gap-2">
                  <span>{market.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {market.currency} ({market.symbol})
                  </span>
                </span>
                {isSelected ? (
                  <Check aria-hidden="true" className="size-4 text-accent" />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
