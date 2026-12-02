import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerCurrentCustomer } from "@/lib/api/server-auth";
import { parseCountryParam } from "@/lib/market";
import { OrderDetailClient } from "@/components/orders/order-detail-client";

export const metadata: Metadata = {
  title: "Order Details",
  description: "View your Japaika order confirmation, status, and receipt.",
  robots: { index: false, follow: false },
};

interface OrderDetailPageProps {
  params: Promise<{ country: string; orderNumber: string }>;
}

export default async function OrderDetailPage({
  params,
}: OrderDetailPageProps) {
  const [{ country: rawCountry, orderNumber }, { user, isSuspended }] =
    await Promise.all([params, getServerCurrentCustomer()]);

  const country = parseCountryParam(rawCountry);
  if (!country || !orderNumber?.trim()) {
    notFound();
  }

  return (
    <OrderDetailClient
      country={country}
      orderNumber={decodeURIComponent(orderNumber)}
      initialUser={user}
      initialSuspended={isSuspended}
    />
  );
}
