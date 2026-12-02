export interface FaqItem {
  id: string;
  category: string | null;
  question: string;
  answer: string;
  sortOrder: number;
  publishedAt: string | null;
  updatedAt: string | null;
}

export interface FaqsListData {
  items: FaqItem[];
  categories: string[];
}

export interface FaqDetailData {
  faq: FaqItem;
}

export interface FaqsQueryParams {
  category?: string;
  uncategorized?: boolean;
  search?: string;
  limit?: number;
}
