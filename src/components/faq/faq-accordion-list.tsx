"use client";

import { prepareFaqAnswerHtml } from "@/lib/faq";
import { cn } from "@/lib/utils";
import type { FaqItem } from "@/types/faq";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";

export interface FaqAccordionListProps {
  items: readonly FaqItem[];
  allowMultiple?: boolean;
  defaultOpenFirst?: boolean;
  showCategoryBadge?: boolean;
  preSanitized?: boolean;
  className?: string;
}

/**
 * Reusable accessible FAQ accordion built on Japaika's official shadcn/ui Accordion,
 * applying Sacred Atelier typography and spacing cleanly without modifying the UI primitive.
 */
export function FaqAccordionList({
  items,
  allowMultiple = false,
  defaultOpenFirst = true,
  showCategoryBadge = false,
  preSanitized = false,
  className,
}: FaqAccordionListProps) {
  if (items.length === 0) {
    return null;
  }

  const defaultValue = defaultOpenFirst && items[0] ? [items[0].id] : [];
  const accordionKey = `${allowMultiple ? "multi" : "single"}-${items[0]?.id ?? "empty"}-${items.length}`;

  return (
    <div
      className={cn(
        "border-y border-border/75",
        className
      )}
    >
      <Accordion
        key={accordionKey}
        multiple={allowMultiple}
        defaultValue={defaultValue}
      >
        {items.map((item) => {
          const safeAnswerHtml = preSanitized
            ? item.answer
            : prepareFaqAnswerHtml(item.answer);

          return (
            <AccordionItem
              key={item.id}
              value={item.id}
              className="border-border/80"
            >
              <AccordionTrigger className="min-h-13 cursor-pointer items-center gap-4 py-4 text-sm text-foreground hover:text-accent hover:no-underline focus-visible:ring-ring/30 sm:text-base [&:hover_[data-slot=accordion-trigger-icon]]:text-accent">
                <span className="flex flex-col items-start gap-1.5 pr-2">
                  {showCategoryBadge && item.category ? (
                    <Badge variant="outline" className="text-[11px]">
                      {item.category}
                    </Badge>
                  ) : null}
                  <span className="leading-snug">{item.question}</span>
                </span>
              </AccordionTrigger>

              <AccordionContent className="pb-5 [&_a]:text-accent [&_a]:decoration-accent/45 [&_a]:hover:text-accent [&_a]:hover:decoration-accent [&_p:not(:last-child)]:mb-2.5">
                <div
                  className="faq-rich-text"
                  dangerouslySetInnerHTML={{ __html: safeAnswerHtml }}
                />
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}
