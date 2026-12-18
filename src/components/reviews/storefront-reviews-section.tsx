import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { fetchStorefrontJson } from "@/lib/api/server-catalog";
import { localizePath, type MarketCountry } from "@/lib/market";
import type { GlobalReviewsResponse } from "@/types/review";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { ReviewCard } from "@/components/reviews/review-card";
import { StarRatingDisplay } from "@/components/reviews/star-rating";

export interface StorefrontReviewsSectionProps {
  country: MarketCountry;
}

/**
 * Server-rendered Homepage community reviews showcase (`GET /api/v1/reviews`).
 * Hides cleanly when there are no approved reviews yet.
 */
export async function StorefrontReviewsSection({
  country,
}: StorefrontReviewsSectionProps) {
  const data = await fetchStorefrontJson<GlobalReviewsResponse>(
    "/reviews?limit=6",
    2500
  );

  if (!data || !Array.isArray(data.items) || data.items.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="home-reviews-heading"
      className="border-t border-border/60 bg-surface-subtle/40 py-14 lg:py-20"
    >
      <Container className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2
            id="home-reviews-heading"
            className="font-editorial text-[2rem] leading-[1.08] tracking-[-0.015em] text-foreground sm:text-[2.4rem]"
          >
            Customer Reviews
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            {data.summary && data.summary.totalReviews > 0 ? (
              <Badge
                variant="secondary"
                className="gap-2 border border-border bg-card px-3.5 py-1.5 text-xs"
              >
                <StarRatingDisplay
                  rating={data.summary.averageRating}
                  size="xs"
                />
                <span className="font-semibold text-foreground tabular-nums">
                  {data.summary.averageRating.toFixed(1)}/5
                </span>
                <span className="text-muted-foreground tabular-nums">
                  ({data.summary.totalReviews}{" "}
                  {data.summary.totalReviews === 1 ? "review" : "reviews"})
                </span>
              </Badge>
            ) : null}

            <Link
              href={localizePath("/products?sort=rating", country)}
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:text-accent hover:underline"
            >
              <span>Shop Top Rated</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              country={country}
              showProductLink
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
