import "server-only";
import { cache } from "react";
import { buildQueryString } from "@/lib/api/axios";
import { fetchStorefrontJson } from "@/lib/api/server-catalog";
import { normalizeFaqsQueryParams } from "@/lib/faq";
import type { FaqItem, FaqsListData, FaqsQueryParams } from "@/types/faq";

export interface StorefrontFaqsResult {
  items: FaqItem[];
  categories: string[];
  isUnavailable: boolean;
}

export const getStorefrontFaqs = cache(
  async (params: FaqsQueryParams = {}): Promise<StorefrontFaqsResult> => {
    const normalized = normalizeFaqsQueryParams(params);
    const queryString = buildQueryString(normalized);
    const data = await fetchStorefrontJson<FaqsListData>(
      `/faqs${queryString}`,
      2500
    );

    if (!data || !Array.isArray(data.items)) {
      return { items: [], categories: [], isUnavailable: true };
    }

    return {
      items: data.items,
      categories: Array.isArray(data.categories) ? data.categories : [],
      isUnavailable: false,
    };
  }
);
