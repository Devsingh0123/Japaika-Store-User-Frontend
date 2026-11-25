import type { Metadata } from "next";
import { getServerCurrentCustomer } from "@/lib/api/server-auth";
import { AccountDashboard } from "@/components/auth/account-dashboard";

export const metadata: Metadata = {
  title: "My Account",
  description:
    "View your verified Japaika account details and manage active authentication sessions.",
  robots: { index: false, follow: false },
};

interface AccountPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function AccountPage({ searchParams }: AccountPageProps) {
  const [params, { user, isSuspended }] = await Promise.all([
    searchParams,
    getServerCurrentCustomer(),
  ]);

  const showWelcome =
    params.welcome === "1" ||
    (Array.isArray(params.welcome) && params.welcome[0] === "1");

  return (
    <AccountDashboard
      initialUser={user}
      initialSuspended={isSuspended}
      showWelcome={showWelcome}
    />
  );
}
