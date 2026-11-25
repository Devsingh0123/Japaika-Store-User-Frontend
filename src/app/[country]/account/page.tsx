import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerCurrentCustomer } from "@/lib/api/server-auth";
import { parseCountryParam } from "@/lib/market";
import { AccountDashboard } from "@/components/auth/account-dashboard";

export const metadata: Metadata = {
  title: "My Account",
  description:
    "View your verified Japaika account details and manage active authentication sessions.",
  robots: { index: false, follow: false },
};

interface AccountPageProps {
  params: Promise<{ country: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AccountPage({
  params,
  searchParams,
}: AccountPageProps) {
  const [{ country: rawCountry }, resolvedSearchParams, { user, isSuspended }] =
    await Promise.all([params, searchParams, getServerCurrentCustomer()]);

  const country = parseCountryParam(rawCountry);
  if (!country) {
    notFound();
  }

  const showWelcome =
    resolvedSearchParams.welcome === "1" ||
    (Array.isArray(resolvedSearchParams.welcome) &&
      resolvedSearchParams.welcome[0] === "1");

  return (
    <AccountDashboard
      country={country}
      initialUser={user}
      initialSuspended={isSuspended}
      showWelcome={showWelcome}
    />
  );
}
