import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStorefrontProductBySlug } from "@/lib/api/server-catalog";
import { publicEnv } from "@/lib/env";
import {
  extractPlainTextExcerpt,
  resolveInitialVariant,
  stripTrailingBrandTitle,
} from "@/lib/product-detail";
import { siteConfig } from "@/lib/site";
import { Container } from "@/components/ui/container";
import { StatusBanner } from "@/components/ui/status-banner";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/catalog/breadcrumbs";
import { ProductJsonLd } from "@/components/seo/product-jsonld";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPurchasePanel } from "@/components/product/product-purchase-panel";
import { ProductDetailsTabs } from "@/components/product/product-details-tabs";
import {
  RelatedProductsSection,
  RelatedProductsSkeleton,
} from "@/components/product/related-products-section";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function getSingleParam(value: string | string[] | undefined): string | null {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }
  return null;
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getStorefrontProductBySlug(slug);

  if (!product) {
    return {
      title: "Product Not Found",
    };
  }

  const title = stripTrailingBrandTitle(product.seo.title, product.name);
  const description =
    product.seo.description?.trim() ||
    product.shortDescription?.trim() ||
    extractPlainTextExcerpt(product.description, 160) ||
    siteConfig.description;

  const canonical = `/products/${product.slug}`;
  const primaryImage =
    product.media.find((m) => m.mediaType === "image")?.mediaUrl ??
    product.media.find((m) => m.thumbnailUrl)?.thumbnailUrl ??
    undefined;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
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
      "product:price:currency": "INR",
      "product:availability": product.availability.inStock ? "instock" : "oos",
    },
  };
}

export default async function ProductDetailPage({
  params,
  searchParams,
}: ProductPageProps) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const { product, isNotFound, isUnavailable } =
    await getStorefrontProductBySlug(slug);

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
          <Link href="/products" className="font-semibold underline">
            browse the catalog
          </Link>
          .
        </StatusBanner>
      </Container>
    );
  }

  const requestedVariantId = getSingleParam(resolvedSearchParams.variant);
  const initialVariant = resolveInitialVariant(product, requestedVariantId);

  const breadcrumbItems: BreadcrumbItem[] = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/products" },
    ...(product.category.parent
      ? [
          {
            label: product.category.parent.name,
            href: `/categories/${product.category.parent.slug}`,
          },
        ]
      : []),
    {
      label: product.category.name,
      href: `/categories/${product.category.slug}`,
    },
    { label: product.name },
  ];

  const canonicalUrl = `${publicEnv.siteUrl}/products/${product.slug}`;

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

      {/* Related Pieces */}
      <Suspense fallback={<RelatedProductsSkeleton />}>
        <RelatedProductsSection
          currentProductId={product.id}
          categorySlug={product.category.slug}
          categoryName={product.category.name}
        />
      </Suspense>
    </>
  );
}
