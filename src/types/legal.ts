export interface LegalPageSeo {
  title: string | null;
  description: string | null;
}

export interface LegalPageSummary {
  id: string;
  title: string;
  slug: string;
  summary: string | null;
  sortOrder: number;
  seo: LegalPageSeo;
  publishedAt: string | null;
  updatedAt: string | null;
}

export interface LegalPageDetail extends LegalPageSummary {
  content: string;
}

export interface LegalPagesListData {
  items: LegalPageSummary[];
}

export interface LegalPageDetailData {
  legalPage: LegalPageDetail;
}
