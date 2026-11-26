import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { localizePath, parseCountryParam } from "@/lib/market";
import { Container } from "@/components/ui/container";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "@/components/catalog/breadcrumbs";
import { WishlistPageClient } from "@/components/wishlist/wishlist-page-client";

interface WishlistPageProps {
  params: Promise<{ country: string }>;
}

export async function generateMetadata({
  params,
}: WishlistPageProps): Promise<Metadata> {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    return { title: "Saved Wishlist" };
  }

  return {
    title: "Saved Wishlist",
    description: "Review gemstones, Rudraksha, and spiritual pieces saved in your Japaika wishlist.",
    alternates: {
      canonical: localizePath("/wishlist", country),
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function WishlistPage({ params }: WishlistPageProps) {
  const { country: rawCountry } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Home", href: localizePath("/", country) },
    { label: "Saved Wishlist" },
  ];

  return (
    <>
      <div className="border-b border-border/75 bg-surface-subtle/50">
        <Container className="py-3 sm:py-3.5">
          <Breadcrumbs items={breadcrumbItems} />
        </Container>
      </div>

      <WishlistPageClient country={country} />
    </>
  );
}
