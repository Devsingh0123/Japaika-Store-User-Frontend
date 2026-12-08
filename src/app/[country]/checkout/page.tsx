import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerCurrentCustomer } from "@/lib/api/server-auth";
import { parseCheckoutMode } from "@/lib/buy-now";
import { parseCountryParam } from "@/lib/market";
import { getSingleSearchParam } from "@/lib/utils";
import { CheckoutClient } from "@/components/checkout/checkout-client";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Japaika order securely with Razorpay.",
  robots: { index: false, follow: false },
};

interface CheckoutPageProps {
  params: Promise<{ country: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CheckoutPage({
  params,
  searchParams,
}: CheckoutPageProps) {
  const [{ country: rawCountry }, resolvedSearchParams, { user, isSuspended }] =
    await Promise.all([params, searchParams, getServerCurrentCustomer()]);

  const country = parseCountryParam(rawCountry);
  if (!country) {
    notFound();
  }

  const mode = parseCheckoutMode(
    getSingleSearchParam(resolvedSearchParams.mode)
  );

  return (
    <CheckoutClient
      key={`${country}:${mode}`}
      country={country}
      mode={mode}
      initialUser={user}
      initialSuspended={isSuspended}
    />
  );
}
