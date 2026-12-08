import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefrontProductBySlug } from "@/lib/api/server-catalog";
import { publicEnv } from "@/lib/env";
import {
  getMarketConfig,
  localizePath,
  parseCountryParam,
} from "@/lib/market";
import {
  extractPlainTextExcerpt,
  resolveInitialVariant,
  stripTrailingBrandTitle,
} from "@/lib/product-detail";
import { siteConfig } from "@/lib/site";
import { getSingleSearchParam } from "@/lib/utils";
import { Container } from "@/components/ui/container";
import { StatusBanner } from "@/components/ui/status-banner";
import {
  Breadcrumbs,
  type BreadcrumbItem,
} from "@/components/catalog/breadcrumbs";
import { ProductJsonLd } from "@/components/seo/product-jsonld";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPurchasePanel } from "@/components/product/product-purchase-panel";
import { ProductDetailsTabs } from "@/components/product/product-details-tabs";
import { ProductReviewsSection } from "@/components/reviews/product-reviews-section";
import {
  RelatedProductsSection,
  RelatedProductsSkeleton,
} from "@/components/product/related-products-section";

interface ProductPageProps {
  params: Promise<{ country: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { country: rawCountry, slug } = await params;
  const country = parseCountryParam(rawCountry);

  if (!country) {
    return { title: "Product Not Found" };
  }

  const { product } = await getStorefrontProductBySlug(slug, country);

  if (!product) {
    return {
      title: "Product Not Found",
    };
  }

  const market = getMarketConfig(country);
  const title = stripTrailingBrandTitle(product.seo.title, product.name);
  const description =
    product.seo.description?.trim() ||
    product.shortDescription?.trim() ||
    extractPlainTextExcerpt(product.description, 160) ||
    siteConfig.description;

  const canonical = localizePath(`/products/${product.slug}`, country);
  const primaryImage =
    product.media.find((m) => m.mediaType === "image")?.mediaUrl ??
    product.media.find((m) => m.thumbnailUrl)?.thumbnailUrl ??
    undefined;

  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        "en-IN": `/in/products/${product.slug}`,
        "en-US": `/us/products/${product.slug}`,
      },
    },
    openGraph: {
      title,
      description,
      locale: market.ogLocale,
      url: canonical,
      ...(primaryImage ? { images: [{ url: primaryImage, alt: product.name }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(primaryImage ? { images: [primaryImage] } : {}),
    },
    other: {
      "product:price:amount": product.pricing.effectivePrice,
      "product:price:currency": product.pricing.currency,
      "product:availability": product.availability.inStock ? "instock" : "oos",
    },
  };
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: ProductPageProps) {
  const [{ country: rawCountry, slug }, resolvedSearchParams] =
    await Promise.all([params, searchParams]);
  const country = parseCountryParam(rawCountry);

  if (!country) {
    notFound();
  }

  const { product, isNotFound, isUnavailable } =
    await getStorefrontProductBySlug(slug, country);

  if (isNotFound) {
    notFound();
  }

  if (isUnavailable || !product) {
    return (
      <Container className="py-12 lg:py-16">
        <StatusBanner
          variant="warning"
          title="Product details are temporarily unavailable"
        >
          We could not load this product right now. Please refresh in a moment or{" "}
          <Link
            href={localizePath("/products", country)}
            className="font-semibold underline"
          >
            browse the catalog
          </Link>
          .
        </StatusBanner>
      </Container>
    );
  }

  const requestedVariantId = getSingleSearchParam(resolvedSearchParams.variant);
  const initialVariant = resolveInitialVariant(product, requestedVariantId);

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Home", href: localizePath("/", country) },
    { label: "Shop", href: localizePath("/products", country) },
    ...(product.category.parent
      ? [
          {
            label: product.category.parent.name,
            href: localizePath(`/categories/${product.category.parent.slug}`, country),
          },
        ]
      : []),
    {
      label: product.category.name,
      href: localizePath(`/categories/${product.category.slug}`, country),
    },
    { label: product.name },
  ];

  const canonicalUrl = `${publicEnv.siteUrl}${localizePath(`/products/${product.slug}`, country)}`;

  return (
    <>
      <ProductJsonLd product={product} activeVariant={initialVariant} />

      {/* Breadcrumb Bar */}
      <div className="border-b border-border/75 bg-surface-subtle/50">
        <Container className="py-3 sm:py-3.5">
          <Breadcrumbs items={breadcrumbItems} />
        </Container>
      </div>

      {/* Primary Studio Gallery + Editorial Buy Box */}
      <section aria-label={product.name} className="py-6 sm:py-8 lg:py-12">
        <Container>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12 xl:gap-14">
            <div className="lg:col-span-7">
              <ProductGallery
                media={product.media}
                productName={product.name}
                categoryName={product.category.name}
                isOutOfStock={product.availability.isOutOfStock}
              />
            </div>

            <div className="lg:col-span-5">
              <ProductPurchasePanel
                product={product}
                initialVariantId={initialVariant?.id ?? null}
                canonicalUrl={canonicalUrl}
              />
            </div>
          </div>
        </Container>
      </section>

      {/* Product Narrative, Specifications, Guidance & Certificate */}
      <section
        aria-label="Detailed product information"
        className="border-t border-border/75 bg-surface-subtle/35 py-10 lg:py-14"
      >
        <Container>
          <ProductDetailsTabs
            product={product}
            activeSku={initialVariant?.sku ?? null}
          />
        </Container>
      </section>

      {/* Product Ratings & Reviews */}
      <ProductReviewsSection product={product} country={country} />

      {/* Related Pieces */}
      <Suspense fallback={<RelatedProductsSkeleton />}>
        <RelatedProductsSection
          currentProductId={product.id}
          categorySlug={product.category.slug}
          categoryName={product.category.name}
          country={country}
        />
      </Suspense>
    </>
  );
}
