"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  LogOut,
  MapPin,
  Package,
  ShieldAlert,
  ShieldCheck,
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
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";

export type AccountTab =
  | "profile"
  | "orders"
  | "reviews"
  | "addresses"
  | "security";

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
  const [recoveryDone, setRecoveryDone] = useState(
    Boolean(initialUser || initialSuspended)
  );
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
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
  const defaultAddress = profileQuery.data?.defaultAddress ?? null;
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

  const handleSignOutAll = async () => {
    isSigningOutRef.current = true;
    setActionError(null);
    try {
      await logoutAllMutation.mutateAsync();
      router.replace(localizePath("/login?loggedOut=all", country));
      router.refresh();
    } catch (error) {
      isSigningOutRef.current = false;
      setActionError(
        isApiClientError(error)
          ? error.message
          : "Unable to revoke other sessions right now. Please try again."
      );
      setConfirmLogoutAll(false);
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

        {/* Editorial Account Header */}
        <div className="flex flex-col gap-5 border-b border-border/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success" className="gap-1">
                <CheckCircle2 aria-hidden="true" className="size-3.5" />
                <span>Verified Email</span>
              </Badge>
              <Badge variant="secondary" className="capitalize">
                {activeUser.status} Account
              </Badge>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              My Account
            </h1>

            <p className="text-sm text-muted-foreground sm:text-base">
              Signed in as{" "}
              {fullName ? (
                <>
                  <span className="font-medium text-foreground">
                    {fullName}
                  </span>{" "}
                  <span className="text-muted-foreground/80">
                    ({activeUser.email})
                  </span>
                </>
              ) : (
                <span className="font-medium text-foreground">
                  {activeUser.email}
                </span>
              )}
            </p>
          </div>

          <Link
            href={localizePath("/products", country)}
            className={cn(
              buttonVariants({ variant: "outline", size: "default" }),
              "min-h-11 self-start sm:self-auto"
            )}
          >
            <span>Explore Collection</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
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
                id: "reviews" as const,
                label: "My Reviews",
                icon: Star,
                badge: null,
              },
              {
                id: "addresses" as const,
                label: "Address Book",
                icon: MapPin,
                badge: addressCount > 0 ? String(addressCount) : null,
              },
              {
                id: "security" as const,
                label: "Sessions & Security",
                icon: ShieldCheck,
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
              defaultAddress={defaultAddress}
              onManageAddresses={() => handleSelectTab("addresses")}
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

        {activeTab === "reviews" ? (
          <div
            role="tabpanel"
            id="account-panel-reviews"
            aria-labelledby="account-tab-reviews"
          >
            <MyReviewsSection country={country} />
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

        {activeTab === "security" ? (
          <div
            role="tabpanel"
            id="account-panel-security"
            aria-labelledby="account-tab-security"
            className="max-w-2xl"
          >
            <section
              aria-labelledby="account-security-heading"
              className="flex flex-col justify-between space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-7"
            >
              <div className="space-y-4">
                <div className="flex items-center gap-2.5 border-b border-border/75 pb-4">
                  <ShieldCheck
                    aria-hidden="true"
                    className="size-5 text-accent"
                  />
                  <h2
                    id="account-security-heading"
                    className="text-lg font-semibold tracking-tight text-foreground sm:text-xl"
                  >
                    Sessions &amp; Security
                  </h2>
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  Your session uses encrypted, HTTP-only authentication cookies
                  with automatic token rotation. Sign out below on shared
                  devices or revoke every active session at once.
                </p>

                <div className="space-y-3 pt-2">
                  <Button
                    type="button"
                    variant="default"
                    size="lg"
                    isLoading={isLoggingOut}
                    disabled={isLoggingOutAll}
                    onClick={() => void handleSignOut()}
                    className="h-11 w-full gap-2 sm:w-auto sm:min-w-52"
                  >
                    <LogOut aria-hidden="true" className="size-4" />
                    <span>Sign Out</span>
                  </Button>

                  <div>
                    {!confirmLogoutAll ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        disabled={isLoggingOut || isLoggingOutAll}
                        onClick={() => setConfirmLogoutAll(true)}
                        className="h-11 w-full gap-2 sm:w-auto sm:min-w-52"
                      >
                        <ShieldAlert aria-hidden="true" className="size-4" />
                        <span>Sign Out From All Devices</span>
                      </Button>
                    ) : (
                      <div
                        role="region"
                        aria-label="Confirm sign out from all devices"
                        className="space-y-3 rounded-xl border border-destructive/30 bg-destructive-soft/60 p-4"
                      >
                        <p className="text-xs font-medium leading-relaxed text-foreground">
                          This will end your active session across all browsers
                          and devices immediately. Continue?
                        </p>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            isLoading={isLoggingOutAll}
                            onClick={() => void handleSignOutAll()}
                            className="min-h-10 flex-1"
                          >
                            Confirm Sign Out All
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isLoggingOutAll}
                            onClick={() => setConfirmLogoutAll(false)}
                            className="min-h-10"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="border-t border-border/75 pt-4 text-xs leading-relaxed text-muted-foreground">
                Support inquiries:{" "}
                <a
                  href={`mailto:${siteConfig.supportEmail}`}
                  className="font-medium text-foreground underline underline-offset-4 hover:text-accent"
                >
                  {siteConfig.supportEmail}
                </a>
              </div>
            </section>
          </div>
        ) : null}
      </div>
    </Container>
  );
}
