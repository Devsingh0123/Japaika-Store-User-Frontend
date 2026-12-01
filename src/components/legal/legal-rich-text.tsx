import { cn } from "@/lib/utils";

export interface LegalRichTextProps {
  html: string;
  className?: string;
}

/**
 * Renders pre-sanitized legal document HTML using Japaika's editorial prose tokens.
 */
export function LegalRichText({ html, className }: LegalRichTextProps) {
  if (!html) {
    return null;
  }

  return (
    <div
      className={cn("legal-rich-text", className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
