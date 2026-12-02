"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FooterNavLink {
  label: string;
  href: string;
  isExternal?: boolean;
}

export interface FooterNavGroupProps {
  title: string;
  ariaLabel: string;
  links: FooterNavLink[];
  className?: string;
}

function FooterLinkRow({ link }: { link: FooterNavLink }) {
  const linkClassName =
    "group relative inline-flex min-h-10 items-center py-1 text-sm text-muted-foreground transition-colors duration-200 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 md:min-h-8";

  const underline = (
    <span
      aria-hidden="true"
      className="absolute bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-accent/70 transition-transform duration-200 ease-out group-hover:scale-x-100"
    />
  );

  if (link.isExternal) {
    return (
      <a
        href={link.href}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClassName}
      >
        <span>{link.label}</span>
        {underline}
      </a>
    );
  }

  return (
    <Link href={link.href} className={linkClassName}>
      <span>{link.label}</span>
      {underline}
    </Link>
  );
}

/**
 * Responsive borderless footer navigation column:
 * - Mobile (`< md`): smooth Framer Motion accordion
 * - Tablet & Desktop (`md+`): always-expanded typographic column
 */
export function FooterNavGroup({
  title,
  ariaLabel,
  links,
  className,
}: FooterNavGroupProps) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();

  return (
    <nav aria-label={ariaLabel} className={cn(className)}>
      {/* Mobile Accordion */}
      <div className="md:hidden">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls={panelId}
          className="flex min-h-11 w-full items-center justify-between gap-3 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <span className="text-base font-semibold tracking-tight text-foreground">
            {title}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-accent transition-transform duration-200",
              isOpen && "rotate-180"
            )}
          />
        </button>

        <AnimatePresence initial={false}>
          {isOpen ? (
            <motion.div
              id={panelId}
              key="mobile-nav-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <ul className="space-y-0.5 pb-2">
                {links.map((link) => (
                  <li key={`${link.href}-${link.label}`}>
                    <FooterLinkRow link={link} />
                  </li>
                ))}
              </ul>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Tablet & Desktop Static Editorial Column */}
      <div className="hidden md:block">
        <h2 className="text-base font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        <ul className="mt-3 space-y-1">
          {links.map((link) => (
            <li key={`${link.href}-${link.label}`}>
              <FooterLinkRow link={link} />
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

export function CopyEmailButton({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      // Ignore clipboard permission errors cleanly
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label={copied ? `Copied ${email}` : `Copy ${email}`}
      title={copied ? "Copied!" : "Copy email address"}
      className="inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      {copied ? (
        <>
          <Check aria-hidden="true" className="size-3.5 text-success" />
          <span className="text-success">Copied</span>
        </>
      ) : (
        <Copy aria-hidden="true" className="size-3.5" />
      )}
      <span className="sr-only" aria-live="polite">
        {copied ? `${email} copied to clipboard` : ""}
      </span>
    </button>
  );
}
