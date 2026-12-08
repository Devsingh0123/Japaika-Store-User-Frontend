import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerCurrentCustomer } from "@/lib/api/server-auth";
import { parseCountryParam } from "@/lib/market";
import { getSingleSearchParam } from "@/lib/utils";
import {
  AccountDashboard,
  type AccountTab,
} from "@/components/auth/account-dashboard";

export const metadata: Metadata = {
  title: "My Account",
  description:
    "Manage your Japaika profile, saved shipping addresses, and active authentication sessions.",
  robots: { index: false, follow: false },
};

interface AccountPageProps {
  params: Promise<{ country: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function parseAccountTab(raw: string | null): AccountTab {
  if (
    raw === "orders" ||
    raw === "reviews" ||
    raw === "addresses" ||
    raw === "security"
  ) {
    return raw;
  }
  return "profile";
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
    getSingleSearchParam(resolvedSearchParams.welcome) === "1";
  const initialTab = parseAccountTab(
    getSingleSearchParam(resolvedSearchParams.tab)
  );

  return (
    <AccountDashboard
      country={country}
      initialUser={user}
      initialSuspended={isSuspended}
      showWelcome={showWelcome}
      initialTab={initialTab}
    />
  );
}
