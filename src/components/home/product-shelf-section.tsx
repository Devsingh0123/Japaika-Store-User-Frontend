import type { StorefrontProductsResult } from "@/lib/api/server-catalog";
import { Container } from "@/components/ui/container";
import { ProductShelf } from "@/components/home/product-shelf";

export interface ProductShelfSectionProps {
  id: string;
  headingId: string;
  heading: string;
  shelfLabel: string;
  className: string;
  result: StorefrontProductsResult;
}

/**
 * Shared homepage carousel section for Best Sellers, New Arrivals, and
 * Featured Collection. Hides completely when no products are returned.
 */
export function ProductShelfSection({
  id,
  headingId,
  heading,
  shelfLabel,
  className,
  result,
}: ProductShelfSectionProps) {
  if (result.isUnavailable || result.items.length === 0) {
    return null;
  }

  return (
    <section id={id} aria-labelledby={headingId} className={className}>
      <Container>
        <ProductShelf
          products={result.items}
          heading={heading}
          headingId={headingId}
          label={shelfLabel}
        />
      </Container>
    </section>
  );
}
