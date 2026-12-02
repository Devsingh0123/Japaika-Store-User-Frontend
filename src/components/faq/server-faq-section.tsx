import { getStorefrontFaqs } from "@/lib/api/server-faq";
import {
  FaqSection,
  type FaqSectionProps,
} from "@/components/faq/faq-section";

export type ServerFaqSectionProps = Omit<FaqSectionProps, "initialData">;

/**
 * Async Server Component wrapper that preloads published FAQs on the server
 * via React.cache and hydrates <FaqSection /> without a client loading flash.
 */
export async function ServerFaqSection({
  category,
  defaultCategory,
  limit = 50,
  hideWhenEmpty = true,
  ...rest
}: ServerFaqSectionProps) {
  const initialCategory = category?.trim() || defaultCategory?.trim() || undefined;
  const { items, categories, isUnavailable } = await getStorefrontFaqs({
    ...(initialCategory ? { category: initialCategory } : {}),
    limit,
  });

  if (!isUnavailable && items.length === 0 && hideWhenEmpty) {
    return null;
  }

  return (
    <FaqSection
      category={category}
      defaultCategory={defaultCategory}
      limit={limit}
      hideWhenEmpty={hideWhenEmpty}
      initialData={isUnavailable ? undefined : { items, categories }}
      {...rest}
    />
  );
}
