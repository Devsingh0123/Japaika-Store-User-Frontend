import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerCurrentCustomer } from "@/lib/api/server-auth";
import { parseCountryParam } from "@/lib/market";
import { CheckoutClient } from "@/components/checkout/checkout-client";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Japaika order securely with Razorpay.",
  robots: { index: false, follow: false },
};

interface CheckoutPageProps {
  params: Promise<{ country: string }>;
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const [{ country: rawCountry }, { user, isSuspended }] = await Promise.all([
    params,
    getServerCurrentCustomer(),
  ]);

  const country = parseCountryParam(rawCountry);
  if (!country) {
    notFound();
  }

  return (
    <CheckoutClient
      country={country}
      initialUser={user}
      initialSuspended={isSuspended}
    />
  );
}
