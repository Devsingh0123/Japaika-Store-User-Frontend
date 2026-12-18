import { apiGet } from "@/lib/api/axios";
import { normalizeFaqsQueryParams } from "@/lib/faq";
import type { FaqsListData, FaqsQueryParams } from "@/types/faq";

export const faqApi = {
  list(
    params: FaqsQueryParams = {},
    signal?: AbortSignal
  ): Promise<FaqsListData> {
    const normalized = normalizeFaqsQueryParams(params);
    return apiGet<FaqsListData>("/faqs", {
      params: normalized,
      skipAuthRefresh: true,
      signal,
    });
  },
};
