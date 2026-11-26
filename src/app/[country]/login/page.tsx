import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getServerCurrentCustomer } from "@/lib/api/server-auth";
import { resolveSafeRedirectPath } from "@/lib/auth-helpers";
import { localizePath, parseCountryParam } from "@/lib/market";
import { getSingleSearchParam } from "@/lib/utils";
import { AuthFlow } from "@/components/auth/auth-flow";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in or automatically create your Japaika customer account with a passwordless 6-digit email verification code.",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  params: Promise<{ country: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function LoginPage({
  params,
  searchParams,
}: LoginPageProps) {
  const [{ country: rawCountry }, resolvedSearchParams, { user, isSuspended }] =
    await Promise.all([params, searchParams, getServerCurrentCustomer()]);

  const country = parseCountryParam(rawCountry);
  if (!country) {
    notFound();
  }

  const defaultAccountPath = localizePath("/account", country);
  const safeNext = resolveSafeRedirectPath(
    getSingleSearchParam(resolvedSearchParams.next),
    defaultAccountPath
  );

  if (user) {
    redirect(safeNext);
  }

  return (
    <AuthFlow
      country={country}
      nextPath={safeNext}
      reason={getSingleSearchParam(resolvedSearchParams.reason)}
      loggedOut={getSingleSearchParam(resolvedSearchParams.loggedOut)}
      initialSuspended={isSuspended}
    />
  );
}
