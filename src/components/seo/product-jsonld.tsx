import { publicEnv } from "@/lib/env";
import { localizePath } from "@/lib/market";
import { extractProductSectionsExcerpt } from "@/lib/product-detail";
import { siteConfig } from "@/lib/site";
import type { ProductDetail, ProductVariantItem } from "@/types/catalog";

export interface ProductJsonLdProps {
  product: ProductDetail;
  activeVariant?: ProductVariantItem | null;
}

const IN_STOCK_URL = "https://schema.org/InStock";
const OUT_OF_STOCK_URL = "https://schema.org/OutOfStock";
const NEW_CONDITION_URL = "https://schema.org/NewCondition";

function buildSchemaImages(product: ProductDetail): string[] {
  const imageUrls = product.media
    .filter((item) => item.mediaType === "image" && item.mediaUrl.trim())
    .map((item) => item.mediaUrl.trim());

  if (imageUrls.length > 0) {
    return imageUrls;
  }

  return product.media
    .map((item) => item.thumbnailUrl?.trim() || "")
    .filter(Boolean);
}

/**
 * Emits Schema.org Product or ProductGroup JSON-LD directly in Server Component
 * HTML synchronized with live SSR pricing, SKU, and availability.
 */
export function ProductJsonLd({ product, activeVariant }: ProductJsonLdProps) {
  const productUrl = `${publicEnv.siteUrl}${localizePath(`/products/${product.slug}`, product.pricing.country)}`;
  const images = buildSchemaImages(product);
  const description =
    product.seo.description?.trim() ||
    product.shortDescription?.trim() ||
    extractProductSectionsExcerpt(product.sections, 260) ||
    siteConfig.description;

  const brand = {
    "@type": "Brand",
    name: siteConfig.name,
  };

  const aggregateRating =
    product.ratingSummary && product.ratingSummary.totalReviews > 0
      ? {
          "@type": "AggregateRating",
          ratingValue: Number(product.ratingSummary.averageRating.toFixed(1)),
          reviewCount: product.ratingSummary.totalReviews,
          bestRating: 5,
          worstRating: 1,
        }
      : undefined;

  if (product.productType === "variant" && product.variants.length > 1) {
    const productGroupSchema = {
      "@context": "https://schema.org",
      "@type": "ProductGroup",
      name: product.name,
      description,
      ...(images.length > 0 ? { image: images } : {}),
      brand,
      category: product.category.name,
      productGroupID: product.id,
      url: productUrl,
      ...(aggregateRating ? { aggregateRating } : {}),
      hasVariant: product.variants.map((variant) => {
        const variantLabel = variant.title?.trim();
        const variantName =
          variantLabel && variantLabel.toLowerCase() !== "default"
            ? `${product.name} — ${variantLabel}`
            : product.name;
        const variantUrl = `${productUrl}?variant=${encodeURIComponent(variant.id)}`;

        return {
          "@type": "Product",
          name: variantName,
          sku: variant.sku,
          ...(images.length > 0 ? { image: images } : {}),
          offers: {
            "@type": "Offer",
            url: variantUrl,
            sku: variant.sku,
            price: variant.effectivePrice,
            priceCurrency: variant.currency,
            availability:
              variant.inStock && variant.isPurchasable
                ? IN_STOCK_URL
                : OUT_OF_STOCK_URL,
            itemCondition: NEW_CONDITION_URL,
          },
        };
      }),
    };

    return (
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productGroupSchema) }}
      />
    );
  }

  const targetVariant = activeVariant ?? product.variants[0] ?? null;
  const isVariantAvailable = targetVariant
    ? targetVariant.inStock && targetVariant.isPurchasable
    : product.availability.inStock && product.availability.isPurchasable;

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description,
    ...(images.length > 0 ? { image: images } : {}),
    ...(targetVariant?.sku ? { sku: targetVariant.sku } : {}),
    brand,
    category: product.category.name,
    url: productUrl,
    ...(aggregateRating ? { aggregateRating } : {}),
    offers: {
      "@type": "Offer",
      url: productUrl,
      ...(targetVariant?.sku ? { sku: targetVariant.sku } : {}),
      price: targetVariant?.effectivePrice ?? product.pricing.effectivePrice,
      priceCurrency: targetVariant?.currency ?? product.pricing.currency,
      availability: isVariantAvailable ? IN_STOCK_URL : OUT_OF_STOCK_URL,
      itemCondition: NEW_CONDITION_URL,
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchema) }}
    />
  );
}
