import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { publicEnv } from "@/lib/env";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  if (items.length === 0) {
    return null;
  }

  const parentItem =
    items.length >= 2 ? items[items.length - 2] : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.label,
      ...(item.href ? { item: `${publicEnv.siteUrl}${item.href}` } : {}),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav
        aria-label="Breadcrumb"
        className={cn("text-xs text-muted-foreground sm:text-sm", className)}
      >
        {/* Mobile Back Affordance */}
        {parentItem?.href ? (
          <Link
            href={parentItem.href}
            className="inline-flex min-h-11 items-center gap-1.5 font-medium text-foreground/85 transition-colors hover:text-accent sm:hidden"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            <span>Back to {parentItem.label}</span>
          </Link>
        ) : null}

        {/* Full Breadcrumb Trail */}
        <ol
          className={cn(
            "flex-wrap items-center gap-1.5",
            parentItem?.href ? "hidden sm:flex" : "flex"
          )}
        >
          {items.map((item, index) => {
            const isCurrent = index === items.length - 1;

            return (
              <li
                key={`${item.label}-${index}`}
                className="inline-flex items-center gap-1.5"
              >
                {index > 0 ? (
                  <ChevronRight
                    aria-hidden="true"
                    className="size-3.5 shrink-0 text-muted-foreground/60"
                  />
                ) : null}

                {isCurrent || !item.href ? (
                  <span
                    aria-current={isCurrent ? "page" : undefined}
                    className="max-w-[240px] truncate font-medium text-foreground"
                  >
                    {item.label}
                  </span>
                ) : (
                  <Link
                    href={item.href}
                    className="max-w-[200px] truncate transition-colors hover:text-accent focus-visible:outline-none focus-visible:underline"
                  >
                    {item.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
