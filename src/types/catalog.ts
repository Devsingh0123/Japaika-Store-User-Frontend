import type { MarketCountry, MarketCurrency } from "../lib/market";
import type { ProductRatingSummary, RatingSummary } from "./review";

export interface CategorySeo {
  title: string | null;
  description: string | null;
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
}

export interface SubcategoryItem {
  id: string;
  parentId: string;
  name: string;
  slug: string;
  description: string | null;
  mobileImageUrl: string | null;
  desktopImageUrl: string | null;
  sortOrder: number;
  productCount: number;
  seo: CategorySeo;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  mobileImageUrl: string | null;
  desktopImageUrl: string | null;
  sortOrder: number;
  productCount: number;
  seo: CategorySeo;
  subcategories: SubcategoryItem[];
}

export interface CategoryDetail extends CategoryItem {
  parentId: string | null;
  parent: CategorySummary | null;
}

export interface CategoriesListData {
  items: CategoryItem[];
}

export interface CategoryDetailData {
  category: CategoryDetail;
}

export type ProductType = "simple" | "variant";
export type ProductMediaType = "image" | "video";
export type ProductSortOption =
  | "newest"
  | "featured"
  | "best_seller"
  | "rating"
  | "price_asc"
  | "price_desc"
  | "name_asc";

export interface ProductMediaItem {
  id: string;
  mediaType: ProductMediaType;
  mediaUrl: string;
  thumbnailUrl: string | null;
  mimeType: string | null;
  durationSeconds: number | null;
  altText: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductPricing {
  country: MarketCountry;
  currency: MarketCurrency;
  price: string;
  salePrice: string | null;
  effectivePrice: string;
  minPrice: string;
  maxPrice: string;
  discountPercent: number;
  taxInclusive: boolean;
  taxLabel: string;
  taxRate: string;
}

export interface ProductAvailability {
  inStock: boolean;
  isOutOfStock: boolean;
  isPurchasable: boolean;
  totalStock: number;
  variantCount: number;
}

export interface ProductCategoryRef extends CategorySummary {
  parent: CategorySummary | null;
}

export interface ProductAssignedCategory extends ProductCategoryRef {
  isPrimary: boolean;
}

export interface ProductListItem {
  id: string;
  name: string;
  slug: string;
  shortDescription: string | null;
  productType: ProductType;
  isFeatured: boolean;
  isBestSeller?: boolean;
  category: ProductCategoryRef;
  categories?: ProductAssignedCategory[];
  primaryMedia: ProductMediaItem | null;
  pricing: ProductPricing;
  availability: ProductAvailability;
  ratingSummary?: ProductRatingSummary;
  hasCertificate: boolean;
  publishedAt: string | null;
}

export interface ProductDetailSection {
  id: string;
  heading: string;
  content: string;
}

export interface ProductVariantOption {
  name: string;
  values: string[];
}

export interface ProductCertificate {
  url: string;
  resourceType: "image" | "raw";
  label: string | null;
}

export interface ProductTaxInfo {
  taxInclusive: boolean;
  label: string;
  rate: string;
  hsnCode: string | null;
}

export interface ProductShippingInfo {
  weightGrams: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  notes: string | null;
}

export interface ProductVariantItem {
  id: string;
  sku: string;
  title: string | null;
  optionValues: Record<string, string> | null;
  country: MarketCountry;
  currency: MarketCurrency;
  price: string;
  salePrice: string | null;
  effectivePrice: string;
  discountPercent: number;
  stockQuantity: number;
  inStock: boolean;
  isLowStock: boolean;
  isOutOfStock: boolean;
  isPurchasable: boolean;
  isDefault: boolean;
  sortOrder: number;
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  productType: ProductType;
  isFeatured: boolean;
  isBestSeller?: boolean;
  shortDescription: string | null;
  sections: ProductDetailSection[];
  variantOptions: ProductVariantOption[];
  category: ProductCategoryRef;
  categories?: ProductAssignedCategory[];
  media: ProductMediaItem[];
  certificate: ProductCertificate | null;
  tax: ProductTaxInfo;
  shipping: ProductShippingInfo | null;
  seo: CategorySeo;
  pricing: ProductPricing;
  availability: ProductAvailability;
  ratingSummary?: RatingSummary;
  defaultVariantId: string | null;
  variants: ProductVariantItem[];
  publishedAt: string | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface ProductsQueryParams {
  country?: MarketCountry;
  page?: number;
  limit?: number;
  search?: string;
  q?: string;
  category?: string;
  categoryId?: string;
  productType?: ProductType;
  featured?: boolean;
  bestSeller?: boolean;
  inStock?: boolean;
  onSale?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSortOption;
}

export interface PaginatedProductsData {
  items: ProductListItem[];
  pagination: PaginationMeta;
}

export interface ProductDetailData {
  product: ProductDetail;
}
