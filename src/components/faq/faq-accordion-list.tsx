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
  compact?: boolean;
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
  compact = false,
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
        "rounded-2xl border border-border/80 bg-card shadow-[0_1px_2px_rgba(26,35,50,0.03)]",
        compact ? "px-4 sm:px-5" : "px-5 sm:px-7",
        className
      )}
    >
      <Accordion
        key={accordionKey}
        multiple={allowMultiple}
        defaultValue={defaultValue}
      >
        {items.map((item) => {
          const safeAnswerHtml = prepareFaqAnswerHtml(item.answer);

          return (
            <AccordionItem
              key={item.id}
              value={item.id}
              className="border-border/80"
            >
              <AccordionTrigger
                className={cn(
                  "min-h-13 cursor-pointer items-center gap-4 text-foreground hover:text-accent hover:no-underline focus-visible:ring-ring/30 [&:hover_[data-slot=accordion-trigger-icon]]:text-accent",
                  compact ? "py-3.5 text-sm" : "py-4 text-sm sm:text-base"
                )}
              >
                <span className="flex flex-col items-start gap-1.5 pr-2">
                  {showCategoryBadge && item.category ? (
                    <Badge variant="outline" className="text-[11px]">
                      {item.category}
                    </Badge>
                  ) : null}
                  <span className="leading-snug">{item.question}</span>
                </span>
              </AccordionTrigger>

              <AccordionContent
                className={cn(
                  "[&_a]:text-accent [&_a]:decoration-accent/45 [&_a]:hover:text-accent [&_a]:hover:decoration-accent [&_p:not(:last-child)]:mb-2.5",
                  compact ? "pb-3.5" : "pb-5"
                )}
              >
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
