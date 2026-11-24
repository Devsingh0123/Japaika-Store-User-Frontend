export type BannerPlacement = "homepage_hero" | "homepage_promo";

export interface BannerItem {
  id: string;
  title: string;
  subtitle: string | null;
  badgeText: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  altText: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  placement: BannerPlacement;
  sortOrder: number;
}

export interface BannersListData {
  items: BannerItem[];
}

export interface BannersQueryParams {
  placement?: BannerPlacement;
  limit?: number;
}
