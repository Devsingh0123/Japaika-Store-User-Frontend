"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LogOut,
  MapPin,
  Package,
  Star,
  User,
} from "lucide-react";
import { isApiClientError } from "@/lib/api/axios";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import {
  useAuthSession,
  useLogoutAllMutation,
  useLogoutMutation,
} from "@/hooks/use-auth";
import { useAddressesQuery, useProfileQuery } from "@/hooks/use-profile";
import type { CustomerUser } from "@/types/auth";
import { AddressBookSection } from "@/components/account/address-book-section";
import { ProfileFormCard } from "@/components/account/profile-form-card";
import { OrderHistorySection } from "@/components/orders/order-history-section";
import { MyReviewsSection } from "@/components/reviews/my-reviews-section";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export type AccountTab = "profile" | "orders" | "addresses" | "reviews";

export interface AccountDashboardProps {
  country?: MarketCountry;
  initialUser: CustomerUser | null;
  initialSuspended?: boolean;
  showWelcome?: boolean;
  initialTab?: AccountTab;
}

export function AccountDashboard({
  country = DEFAULT_COUNTRY,
  initialUser,
  initialSuspended = false,
  showWelcome = false,
  initialTab = "profile",
}: AccountDashboardProps) {
  const router = useRouter();
  const {
    user: ctxUser,
    status: ctxStatus,
    suspendedMessage,
    setAuthenticatedUser,
    restoreSession,
  } = useAuthSession();
  const logoutMutation = useLogoutMutation();
  const logoutAllMutation = useLogoutAllMutation();

  const [activeTab, setActiveTab] = useState<AccountTab>(initialTab);
  const [prevInitialTab, setPrevInitialTab] = useState<AccountTab>(initialTab);
  if (initialTab !== prevInitialTab) {
    setPrevInitialTab(initialTab);
    setActiveTab(initialTab);
  }

  const [recoveryDone, setRecoveryDone] = useState(
    Boolean(initialUser || initialSuspended)
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const isLoggingOut = logoutMutation.isPending;
  const isLoggingOutAll = logoutAllMutation.isPending;

  const syncedInitialUserIdRef = useRef<string | null>(null);
  const recoveryPromiseRef = useRef<Promise<CustomerUser | null> | null>(null);
  const isSigningOutRef = useRef(false);

  const sessionUser = ctxUser ?? initialUser;
  const isSuspended = initialSuspended || ctxStatus === "suspended";

  const profileQuery = useProfileQuery(Boolean(sessionUser) && !isSuspended);
  const addressesQuery = useAddressesQuery({
    enabled: Boolean(sessionUser) && !isSuspended,
  });

  const activeUser = profileQuery.data?.user ?? sessionUser;
  const addressCount = addressesQuery.data?.length ?? 0;

  // 1. Sync SSR-verified user into Redux authSlice once per user ID
  useEffect(() => {
    if (!initialUser || syncedInitialUserIdRef.current === initialUser.id) {
      return;
    }
    syncedInitialUserIdRef.current = initialUser.id;
    setAuthenticatedUser(initialUser);
  }, [initialUser, setAuthenticatedUser]);

  // 2. Single-shot refresh recovery when SSR lacked a readable access cookie
  useEffect(() => {
    if (initialUser || initialSuspended) {
      return;
    }

    if (!recoveryPromiseRef.current) {
      recoveryPromiseRef.current = restoreSession({ force: true });
    }

    let cancelled = false;
    void recoveryPromiseRef.current.then(() => {
      if (!cancelled) {
        setRecoveryDone(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [initialUser, initialSuspended, restoreSession]);

  // 3. Redirect unauthenticated visitors once recovery finishes (suspended shows banner)
  useEffect(() => {
    if (initialUser || initialSuspended || !recoveryDone) {
      return;
    }
    if (isSigningOutRef.current) {
      return;
    }
    if (!ctxUser && !isSuspended && ctxStatus === "unauthenticated") {
      const accountPath = localizePath("/account", country);
      const loginPath = localizePath("/login", country);
      router.replace(`${loginPath}?next=${encodeURIComponent(accountPath)}`);
    }
  }, [
    country,
    initialUser,
    initialSuspended,
    recoveryDone,
    ctxUser,
    isSuspended,
    ctxStatus,
    router,
  ]);

  const handleSelectTab = (nextTab: AccountTab) => {
    setActiveTab(nextTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextTab === "profile") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", nextTab);
      }
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  };

  const handleSignOut = async () => {
    isSigningOutRef.current = true;
    setActionError(null);
    try {
      await logoutMutation.mutateAsync();
    } catch {
      // onSettled clears local session cleanly
    }
    router.replace(localizePath("/login?loggedOut=1", country));
    router.refresh();
  };

  const handleSignOutAll = async (): Promise<boolean> => {
    isSigningOutRef.current = true;
    setActionError(null);
    try {
      await logoutAllMutation.mutateAsync();
      router.replace(localizePath("/login?loggedOut=all", country));
      router.refresh();
      return true;
    } catch (error) {
      isSigningOutRef.current = false;
      setActionError(
        isApiClientError(error)
          ? error.message
          : "Unable to revoke other sessions right now. Please try again."
      );
      return false;
    }
  };

  if (isSuspended) {
    return (
      <Container className="py-12 lg:py-16">
        <div className="mx-auto max-w-2xl">
          <StatusBanner variant="error" title="Account Suspended">
            <p>
              {suspendedMessage ||
                "Your customer account has been suspended and cannot access account features."}
            </p>
            <p className="mt-2">
              Please contact support at{" "}
              <a
                href={`mailto:${siteConfig.supportEmail}?subject=Suspended%20Account%20Inquiry`}
                className="font-semibold underline underline-offset-4"
              >
                {siteConfig.supportEmail}
              </a>{" "}
              for assistance, or{" "}
              <Link
                href={localizePath("/", country)}
                className="font-semibold underline underline-offset-4"
              >
                return to storefront
              </Link>
              .
            </p>
          </StatusBanner>
        </div>
      </Container>
    );
  }

  if (!activeUser || (!initialUser && !recoveryDone)) {
    return (
      <Container className="py-8 sm:py-12 lg:py-16">
        <div
          aria-busy="true"
          aria-label="Restoring account session"
          className="mx-auto max-w-5xl space-y-6"
        >
          <div className="space-y-3">
            <Skeleton className="h-10 w-56" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <Skeleton className="h-64 rounded-2xl lg:col-span-7" />
            <Skeleton className="h-64 rounded-2xl lg:col-span-5" />
          </div>
        </div>
      </Container>
    );
  }

  const fullName = activeUser.fullName?.trim() || null;

  return (
    <Container className="py-8 sm:py-12 lg:py-16">
      <div className="mx-auto max-w-5xl space-y-8">
        {showWelcome ? (
          <StatusBanner variant="success" title="Welcome to Japaika">
            Your email is verified and your customer account has been created.
          </StatusBanner>
        ) : null}

        {actionError ? (
          <StatusBanner variant="error">{actionError}</StatusBanner>
        ) : null}

        {/* Account Header */}
        <div className="flex flex-col gap-4 border-b border-border/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              My Account
            </h1>

            <p className="text-sm text-muted-foreground">
              {fullName ? (
                <>
                  <span className="font-medium text-foreground">
                    {fullName}
                  </span>{" "}
                  <span>({activeUser.email})</span>
                </>
              ) : (
                <span className="font-medium text-foreground">
                  {activeUser.email}
                </span>
              )}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="default"
            isLoading={isLoggingOut}
            disabled={isLoggingOutAll}
            onClick={() => void handleSignOut()}
            className="min-h-10 gap-2 self-start sm:self-auto"
          >
            <LogOut aria-hidden="true" className="size-4" />
            <span>Sign Out</span>
          </Button>
        </div>

        {/* Account Section Tabs */}
        <div
          role="tablist"
          aria-label="Account sections"
          className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-border pb-px"
        >
          {(
            [
              {
                id: "profile" as const,
                label: "Profile",
                icon: User,
                badge: null,
              },
              {
                id: "orders" as const,
                label: "Orders",
                icon: Package,
                badge: null,
              },
              {
                id: "addresses" as const,
                label: "Address Book",
                icon: MapPin,
                badge: addressCount > 0 ? String(addressCount) : null,
              },
              {
                id: "reviews" as const,
                label: "My Reviews",
                icon: Star,
                badge: null,
              },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`account-tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`account-panel-${tab.id}`}
                onClick={() => handleSelectTab(tab.id)}
                className={cn(
                  "relative inline-flex min-h-12 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40",
                  isSelected
                    ? "border-accent text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  aria-hidden="true"
                  className={cn(
                    "size-4",
                    isSelected ? "text-accent" : "text-muted-foreground"
                  )}
                />
                <span>{tab.label}</span>
                {tab.badge ? (
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold text-foreground tabular-nums">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        {activeTab === "profile" ? (
          <div
            role="tabpanel"
            id="account-panel-profile"
            aria-labelledby="account-tab-profile"
          >
            <ProfileFormCard
              key={`${activeUser.id}:${activeUser.fullName ?? ""}:${activeUser.phone ?? ""}`}
              user={activeUser}
              onSignOutAll={handleSignOutAll}
              isLoggingOut={isLoggingOut}
              isLoggingOutAll={isLoggingOutAll}
            />
          </div>
        ) : null}

        {activeTab === "orders" ? (
          <div
            role="tabpanel"
            id="account-panel-orders"
            aria-labelledby="account-tab-orders"
          >
            <OrderHistorySection country={country} />
          </div>
        ) : null}

        {activeTab === "addresses" ? (
          <div
            role="tabpanel"
            id="account-panel-addresses"
            aria-labelledby="account-tab-addresses"
          >
            <AddressBookSection country={country} user={activeUser} />
          </div>
        ) : null}

        {activeTab === "reviews" ? (
          <div
            role="tabpanel"
            id="account-panel-reviews"
            aria-labelledby="account-tab-reviews"
          >
            <MyReviewsSection country={country} />
          </div>
        ) : null}
      </div>
    </Container>
  );
}
