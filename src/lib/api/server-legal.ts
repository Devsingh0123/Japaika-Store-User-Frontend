import "server-only";
import { cache } from "react";
import { normalizeLegalSlug } from "@/lib/legal";
import {
  fetchDetailBySlug,
  fetchStorefrontJson,
} from "@/lib/api/server-catalog";
import type {
  LegalPageDetail,
  LegalPageDetailData,
  LegalPagesListData,
  LegalPageSummary,
} from "@/types/legal";

export interface StorefrontLegalPagesResult {
  items: LegalPageSummary[];
  isUnavailable: boolean;
}

export interface StorefrontLegalPageDetailResult {
  legalPage: LegalPageDetail | null;
  isNotFound: boolean;
  isUnavailable: boolean;
}

export const getStorefrontLegalPages = cache(
  async (limit = 50): Promise<StorefrontLegalPagesResult> => {
    const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 50);
    const data = await fetchStorefrontJson<LegalPagesListData>(
      `/legal-pages?limit=${safeLimit}`,
      2500
    );

    if (!data || !Array.isArray(data.items)) {
      return { items: [], isUnavailable: true };
    }

    return { items: data.items, isUnavailable: false };
  }
);

export const getStorefrontLegalPageBySlug = cache(
  async (rawSlug: string): Promise<StorefrontLegalPageDetailResult> => {
    const normalizedSlug = normalizeLegalSlug(rawSlug);
    if (!normalizedSlug) {
      return { legalPage: null, isNotFound: true, isUnavailable: false };
    }

    const result = await fetchDetailBySlug<LegalPageDetailData>(
      `/legal-pages/${encodeURIComponent(normalizedSlug)}`,
      3000
    );

    if (result.isNotFound) {
      return { legalPage: null, isNotFound: true, isUnavailable: false };
    }

    if (result.isUnavailable || !result.data?.legalPage) {
      return { legalPage: null, isNotFound: false, isUnavailable: true };
    }

    return {
      legalPage: result.data.legalPage,
      isNotFound: false,
      isUnavailable: false,
    };
  }
);
