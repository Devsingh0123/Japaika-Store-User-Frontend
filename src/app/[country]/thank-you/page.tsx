import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerCurrentCustomer } from "@/lib/api/server-auth";
import { parseThankYouOrderParam } from "@/lib/checkout-helpers";
import { parseCountryParam } from "@/lib/market";
import { getSingleSearchParam } from "@/lib/utils";
import { ThankYouClient } from "@/components/checkout/thank-you-client";

export const metadata: Metadata = {
  title: "Thank You",
  description: "Thank you for your order with Japaika.",
  robots: { index: false, follow: false },
};

interface ThankYouPageProps {
  params: Promise<{ country: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ThankYouPage({
  params,
  searchParams,
}: ThankYouPageProps) {
  const [{ country: rawCountry }, resolvedSearchParams, { user }] =
    await Promise.all([params, searchParams, getServerCurrentCustomer()]);

  const country = parseCountryParam(rawCountry);
  if (!country) {
    notFound();
  }

  const orderNumber = parseThankYouOrderParam(
    getSingleSearchParam(resolvedSearchParams.order)
  );

  return (
    <ThankYouClient
      country={country}
      orderNumber={orderNumber}
      customerEmail={user?.email ?? null}
    />
  );
}
