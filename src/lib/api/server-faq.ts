import "server-only";
import { cache } from "react";
import { buildQueryString } from "@/lib/api/axios";
import {
  fetchDetailBySlug,
  fetchStorefrontJson,
} from "@/lib/api/server-catalog";
import { isValidFaqId, normalizeFaqsQueryParams } from "@/lib/faq";
import type {
  FaqDetailData,
  FaqItem,
  FaqsListData,
  FaqsQueryParams,
} from "@/types/faq";

export interface StorefrontFaqsResult {
  items: FaqItem[];
  categories: string[];
  isUnavailable: boolean;
}

export interface StorefrontFaqDetailResult {
  faq: FaqItem | null;
  isNotFound: boolean;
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

export const getStorefrontFaqById = cache(
  async (rawId: string): Promise<StorefrontFaqDetailResult> => {
    if (!isValidFaqId(rawId)) {
      return { faq: null, isNotFound: true, isUnavailable: false };
    }

    const result = await fetchDetailBySlug<FaqDetailData>(
      `/faqs/${encodeURIComponent(rawId.trim())}`,
      2500
    );

    if (result.isNotFound) {
      return { faq: null, isNotFound: true, isUnavailable: false };
    }

    if (result.isUnavailable || !result.data?.faq) {
      return { faq: null, isNotFound: false, isUnavailable: true };
    }

    return {
      faq: result.data.faq,
      isNotFound: false,
      isUnavailable: false,
    };
  }
);
