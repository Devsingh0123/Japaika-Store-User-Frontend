import { Suspense, type ReactNode } from "react";
import { notFound } from "next/navigation";
import { parseCountryParam } from "@/lib/market";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import {
  HeaderSkeleton,
  SiteHeader,
} from "@/components/layout/site-header";
import { FooterSkeleton, SiteFooter } from "@/components/layout/site-footer";
import { CartDrawer } from "@/components/cart/cart-drawer";

interface CountryLayoutProps {
  children: ReactNode;
  params: Promise<{ country: string }>;
}

export default async function CountryLayout({
  children,
  params,
}: CountryLayoutProps) {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  return (
    <>
      <AnnouncementBar country={country} />

      <Suspense fallback={<HeaderSkeleton />}>
        <SiteHeader country={country} />
      </Suspense>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <Suspense fallback={<FooterSkeleton />}>
        <SiteFooter country={country} />
      </Suspense>

      <CartDrawer country={country} />
    </>
  );
}
