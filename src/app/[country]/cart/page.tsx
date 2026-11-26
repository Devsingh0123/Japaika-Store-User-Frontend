import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { localizePath, parseCountryParam } from "@/lib/market";
import { Container } from "@/components/ui/container";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "@/components/catalog/breadcrumbs";
import { CartPageClient } from "@/components/cart/cart-page-client";

interface CartPageProps {
  params: Promise<{ country: string }>;
}

export async function generateMetadata({
  params,
}: CartPageProps): Promise<Metadata> {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    return { title: "Shopping Cart" };
  }

  return {
    title: "Shopping Cart",
    description: "Review items saved in your Japaika shopping cart.",
    alternates: {
      canonical: localizePath("/cart", country),
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function CartPage({ params }: CartPageProps) {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Home", href: localizePath("/", country) },
    { label: "Shopping Cart" },
  ];

  return (
    <>
      <div className="border-b border-border/75 bg-surface-subtle/50">
        <Container className="py-3 sm:py-3.5">
          <Breadcrumbs items={breadcrumbItems} />
        </Container>
      </div>

      <CartPageClient country={country} />
    </>
  );
}
