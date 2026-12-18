import { getStorefrontCategories } from "@/lib/api/server-catalog";
import { DEFAULT_COUNTRY, type MarketCountry } from "@/lib/market";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { HeaderClient } from "@/components/layout/header-client";

export interface SiteHeaderProps {
  country?: MarketCountry;
}

export async function SiteHeader({
  country = DEFAULT_COUNTRY,
}: SiteHeaderProps) {
  const { categories } = await getStorefrontCategories(country);

  return <HeaderClient categories={categories} country={country} />;
}

export function HeaderSkeleton() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95">
      <Container>
        <div className="flex min-h-16 items-center justify-between gap-4 py-2 lg:min-h-[74px] lg:py-2.5">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-9 rounded-lg lg:hidden" />
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="h-5 w-24" />
          </div>

          <div className="hidden items-center gap-6 lg:flex">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>

          <div className="flex items-center gap-2">
            <Skeleton className="hidden h-8 w-16 rounded-full sm:block" />
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="size-9 rounded-full" />
          </div>
        </div>
      </Container>
    </header>
  );
}
