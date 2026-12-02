"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { faqApi } from "@/lib/api/faq.api";
import { normalizeFaqsQueryParams } from "@/lib/faq";
import { queryKeys } from "@/lib/query/query-keys";
import type { FaqsListData, FaqsQueryParams } from "@/types/faq";

export interface UseFaqsQueryOptions {
  enabled?: boolean;
  initialData?: FaqsListData;
}

/**
 * Fetches published, non-deleted FAQs via GET /api/v1/faqs with dynamic
 * category/search filtering and smooth placeholder preservation between tabs.
 */
export function useFaqsQuery(
  params: FaqsQueryParams = {},
  options?: UseFaqsQueryOptions
) {
  const normalized = normalizeFaqsQueryParams(params);
  const enabled = options?.enabled ?? true;

  return useQuery({
    queryKey: queryKeys.faqs.list(normalized),
    queryFn: ({ signal }) => faqApi.list(normalized, signal),
    enabled,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
    ...(options?.initialData ? { initialData: options.initialData } : {}),
  });
}
