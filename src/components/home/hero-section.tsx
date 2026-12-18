import { getHomepageHeroBanners } from "@/lib/api/server-catalog";
import { DEFAULT_COUNTRY, type MarketCountry } from "@/lib/market";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { HeroBannerCarousel } from "@/components/home/hero-banner-carousel";

export async function HeroSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const { items, isUnavailable } = await getHomepageHeroBanners();

  if (isUnavailable || items.length === 0) {
    return null;
  }

  return <HeroBannerCarousel banners={items} country={country} />;
}

export function HeroSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading storefront hero"
      className="relative overflow-hidden bg-primary text-primary-foreground"
    >
      <Container className="flex min-h-[500px] flex-col justify-end pt-12 pb-14 sm:min-h-[540px] sm:pt-16 sm:pb-16 lg:min-h-[600px] lg:justify-center lg:py-20">
        <div className="max-w-2xl space-y-5">
          <Skeleton className="h-7 w-40 rounded-full bg-primary-foreground/15" />
          <div className="space-y-3">
            <Skeleton className="h-11 w-full max-w-xl bg-primary-foreground/15 sm:h-14" />
            <Skeleton className="h-11 w-4/5 max-w-md bg-primary-foreground/15 sm:h-14" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-4 w-full max-w-lg bg-primary-foreground/12" />
            <Skeleton className="h-4 w-3/4 max-w-md bg-primary-foreground/12" />
          </div>
          <div className="pt-1">
            <Skeleton className="h-12 w-44 rounded-lg bg-gold/40" />
          </div>
        </div>
      </Container>
    </section>
  );
}
