import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerCurrentCustomer } from "@/lib/api/server-auth";
import { parseCountryParam } from "@/lib/market";
import { getSingleSearchParam } from "@/lib/utils";
import { OrderDetailClient } from "@/components/orders/order-detail-client";

export const metadata: Metadata = {
  title: "Order Details",
  description: "View your Japaika order confirmation, status, and receipt.",
  robots: { index: false, follow: false },
};

interface OrderDetailPageProps {
  params: Promise<{ country: string; orderNumber: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function OrderDetailPage({
  params,
  searchParams,
}: OrderDetailPageProps) {
  const [
    { country: rawCountry, orderNumber },
    resolvedSearchParams,
    { user, isSuspended },
  ] = await Promise.all([params, searchParams, getServerCurrentCustomer()]);

  const country = parseCountryParam(rawCountry);
  if (!country || !orderNumber?.trim()) {
    notFound();
  }

  const showConfirmation =
    getSingleSearchParam(resolvedSearchParams.confirmed) === "1";

  return (
    <OrderDetailClient
      country={country}
      orderNumber={decodeURIComponent(orderNumber)}
      initialUser={user}
      initialSuspended={isSuspended}
      showConfirmation={showConfirmation}
    />
  );
}
