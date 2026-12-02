import { apiGet } from "@/lib/api/axios";
import { isValidFaqId, normalizeFaqsQueryParams } from "@/lib/faq";
import type {
  FaqDetailData,
  FaqItem,
  FaqsListData,
  FaqsQueryParams,
} from "@/types/faq";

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

  async getById(id: string, signal?: AbortSignal): Promise<FaqItem> {
    if (!isValidFaqId(id)) {
      throw new Error("Invalid FAQ ID format.");
    }
    const data = await apiGet<FaqDetailData>(
      `/faqs/${encodeURIComponent(id.trim())}`,
      {
        skipAuthRefresh: true,
        signal,
      }
    );
    return data.faq;
  },
};
