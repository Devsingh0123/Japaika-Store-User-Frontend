import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerCurrentCustomer } from "@/lib/api/server-auth";
import { resolveSafeRedirectPath } from "@/lib/auth-helpers";
import { AuthFlow } from "@/components/auth/auth-flow";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in or automatically create your Japaika customer account with a passwordless 6-digit email verification code.",
  robots: { index: false, follow: false },
};

interface LoginPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(value: string | string[] | undefined): string | null {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }
  return null;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [params, { user, isSuspended }] = await Promise.all([
    searchParams,
    getServerCurrentCustomer(),
  ]);

  const safeNext = resolveSafeRedirectPath(
    getSingleParam(params.next),
    "/account"
  );

  if (user) {
    redirect(safeNext);
  }

  return (
    <AuthFlow
      nextPath={safeNext}
      reason={getSingleParam(params.reason)}
      loggedOut={getSingleParam(params.loggedOut)}
      initialSuspended={isSuspended}
    />
  );
}
