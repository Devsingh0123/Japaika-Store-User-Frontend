import { getStorefrontCategories } from "@/lib/api/server-catalog";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { HeaderClient } from "@/components/layout/header-client";

export async function SiteHeader() {
  const { categories } = await getStorefrontCategories();

  return <HeaderClient categories={categories} />;
}

export function HeaderSkeleton() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95">
      <Container>
        <div className="flex h-16 items-center justify-between gap-4 lg:h-[72px]">
          <Skeleton className="h-9 w-36" />
          <div className="hidden items-center gap-4 lg:flex">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="size-10 rounded-lg" />
            <Skeleton className="size-10 rounded-lg" />
          </div>
        </div>
      </Container>
    </header>
  );
}
