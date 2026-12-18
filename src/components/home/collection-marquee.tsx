import { getStorefrontCategories } from "@/lib/api/server-catalog";
import { buildMarqueeItems } from "@/lib/homepage";
import { DEFAULT_COUNTRY, type MarketCountry } from "@/lib/market";
import { cn } from "@/lib/utils";

export interface CollectionMarqueeProps {
  items: string[];
}

function MarqueeTrack({
  items,
  decorative = false,
}: {
  items: string[];
  decorative?: boolean;
}) {
  return (
    <ul
      aria-hidden={decorative || undefined}
      className={cn(
        "flex shrink-0 items-center",
        decorative
          ? "motion-reduce:hidden"
          : "motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-2"
      )}
    >
      {items.map((item) => (
        <li
          key={decorative ? `dup-${item}` : item}
          className="flex shrink-0 items-center gap-6 pr-6 sm:gap-8 sm:pr-8"
        >
          <span className="font-editorial whitespace-nowrap text-lg tracking-[0.02em] text-primary-foreground/95 sm:text-xl">
            {item}
          </span>
          <span
            aria-hidden="true"
            className="size-1.5 shrink-0 rotate-45 bg-gold/85"
          />
        </li>
      ))}
    </ul>
  );
}

export function CollectionMarquee({ items }: CollectionMarqueeProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Japaika collections and craft"
      className="relative w-full overflow-hidden border-t border-white/10 bg-primary text-primary-foreground"
    >
      {/* Symmetrical Edge Fade Masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-primary to-transparent motion-reduce:hidden sm:w-20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-primary to-transparent motion-reduce:hidden sm:w-20"
      />

      {/* Seamless Right-to-Left Scrolling Track */}
      <div
        data-testid="collection-marquee-track"
        className="animate-japaika-marquee flex w-max items-center py-3.5 sm:py-4 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-2 motion-reduce:px-6"
      >
        <MarqueeTrack items={items} />
        <MarqueeTrack items={items} decorative />
      </div>
    </section>
  );
}

export async function CollectionMarqueeSection({
  country = DEFAULT_COUNTRY,
}: {
  country?: MarketCountry;
}) {
  const { categories } = await getStorefrontCategories(country);
  const marqueeItems = buildMarqueeItems(
    categories.map((category) => category.name),
    country
  );

  return <CollectionMarquee items={marqueeItems} />;
}

export function CollectionMarqueeSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="h-14 w-full border-t border-white/10 bg-primary sm:h-[60px]"
    />
  );
}
