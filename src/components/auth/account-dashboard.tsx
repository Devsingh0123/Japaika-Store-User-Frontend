"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  LogOut,
  Mail,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { isApiClientError } from "@/lib/api/axios";
import { formatAuthTimestamp } from "@/lib/auth-helpers";
import {
  DEFAULT_COUNTRY,
  localizePath,
  type MarketCountry,
} from "@/lib/market";
import { siteConfig } from "@/lib/site";
import type { CustomerUser } from "@/types/auth";
import {
  useAuthSession,
  useLogoutAllMutation,
  useLogoutMutation,
} from "@/hooks/use-auth";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBanner } from "@/components/ui/status-banner";
import { cn } from "@/lib/utils";

export interface AccountDashboardProps {
  country?: MarketCountry;
  initialUser: CustomerUser | null;
  initialSuspended?: boolean;
  showWelcome?: boolean;
}

export function AccountDashboard({
  country = DEFAULT_COUNTRY,
  initialUser,
  initialSuspended = false,
  showWelcome = false,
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

  const activeUser = ctxUser ?? initialUser;
  const isSuspended = initialSuspended || ctxStatus === "suspended";

  // 1. Sync SSR-verified user into AuthContext once per user ID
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
  const memberSince = formatAuthTimestamp(activeUser.createdAt);
  const lastLogin = formatAuthTimestamp(activeUser.lastLoginAt);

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

            <h1 className="font-heading text-3xl font-normal tracking-tight text-foreground sm:text-4xl">
              My Account
            </h1>

            <p className="text-sm text-muted-foreground sm:text-base">
              Signed in as{" "}
              {fullName ? (
                <>
                  <span className="font-medium text-foreground">{fullName}</span>{" "}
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

        {/* Main 2-Column Content */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Account Overview */}
          <section
            aria-labelledby="account-overview-heading"
            className="space-y-5 rounded-2xl border border-border bg-card p-6 sm:p-7 lg:col-span-7"
          >
            <div className="flex items-center gap-2.5 border-b border-border/75 pb-4">
              <Mail aria-hidden="true" className="size-5 text-accent" />
              <h2
                id="account-overview-heading"
                className="font-heading text-2xl font-medium text-foreground"
              >
                Account Details
              </h2>
            </div>

            <dl className="divide-y divide-border/75">
              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:col-span-4">
                  Email Address
                </dt>
                <dd className="text-sm font-medium text-foreground sm:col-span-8">
                  {activeUser.email}
                </dd>
              </div>

              {activeUser.fullName ? (
                <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:col-span-4">
                    Full Name
                  </dt>
                  <dd className="text-sm font-medium text-foreground sm:col-span-8">
                    {activeUser.fullName}
                  </dd>
                </div>
              ) : null}

              {activeUser.phone ? (
                <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:col-span-4">
                    Phone
                  </dt>
                  <dd className="text-sm font-medium text-foreground sm:col-span-8">
                    {activeUser.phone}
                  </dd>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:col-span-4">
                  Verification Status
                </dt>
                <dd className="text-sm font-medium text-success sm:col-span-8">
                  {activeUser.isEmailVerified ? "Email Verified" : "Pending"}
                </dd>
              </div>

              {memberSince ? (
                <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:col-span-4">
                    Member Since
                  </dt>
                  <dd className="text-sm text-foreground sm:col-span-8">
                    {memberSince}
                  </dd>
                </div>
              ) : null}

              {lastLogin ? (
                <div className="grid grid-cols-1 gap-1 py-3.5 sm:grid-cols-12 sm:gap-4">
                  <dt className="text-xs font-semibold tracking-wide text-muted-foreground uppercase sm:col-span-4">
                    Last Sign-In
                  </dt>
                  <dd className="text-sm text-foreground sm:col-span-8">
                    {lastLogin}
                  </dd>
                </div>
              ) : null}
            </dl>

            <StatusBanner variant="info" title="Upcoming Account Modules">
              Profile updates, saved addresses, order history, and wishlist
              management will open in subsequent storefront milestones once their
              backend APIs go live.
            </StatusBanner>
          </section>

          {/* Session & Security Controls */}
          <section
            aria-labelledby="account-security-heading"
            className="flex flex-col justify-between space-y-6 rounded-2xl border border-border bg-card p-6 sm:p-7 lg:col-span-5"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2.5 border-b border-border/75 pb-4">
                <ShieldCheck aria-hidden="true" className="size-5 text-accent" />
                <h2
                  id="account-security-heading"
                  className="font-heading text-2xl font-medium text-foreground"
                >
                  Sessions &amp; Security
                </h2>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">
                Your session uses encrypted, HTTP-only authentication cookies
                with automatic token rotation. Sign out below on shared devices
                or revoke every active session at once.
              </p>

              <div className="space-y-3 pt-2">
                <Button
                  type="button"
                  variant="default"
                  size="lg"
                  isLoading={isLoggingOut}
                  disabled={isLoggingOutAll}
                  onClick={() => void handleSignOut()}
                  className="h-11 w-full gap-2"
                >
                  <LogOut aria-hidden="true" className="size-4" />
                  <span>Sign Out</span>
                </Button>

                {!confirmLogoutAll ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    disabled={isLoggingOut || isLoggingOutAll}
                    onClick={() => setConfirmLogoutAll(true)}
                    className="h-11 w-full gap-2"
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
                      This will end your active session across all browsers and
                      devices immediately. Continue?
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
      </div>
    </Container>
  );
}
