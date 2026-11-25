import { Container } from "@/components/ui/container";
import {
  DEFAULT_COUNTRY,
  getMarketPricingCopy,
  type MarketCountry,
} from "@/lib/market";

export interface AnnouncementBarProps {
  country?: MarketCountry;
}

export function AnnouncementBar({
  country = DEFAULT_COUNTRY,
}: AnnouncementBarProps) {
  const { announcement } = getMarketPricingCopy(country);

  return (
    <div className="bg-primary text-primary-foreground">
      <Container className="flex min-h-9 items-center justify-center gap-2.5 py-1.5 text-center text-xs font-medium tracking-wide sm:text-[13px]">
        <span
          aria-hidden="true"
          className="size-1.5 shrink-0 rotate-45 bg-gold"
        />
        <span>{announcement}</span>
      </Container>
    </div>
  );
}
