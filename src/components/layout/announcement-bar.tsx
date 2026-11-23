import { ShieldCheck } from "lucide-react";
import { Container } from "@/components/ui/container";
import { siteConfig } from "@/lib/site";

export function AnnouncementBar() {
  return (
    <div className="bg-primary text-primary-foreground">
      <Container className="flex min-h-9 items-center justify-center gap-2 py-1.5 text-center text-xs font-medium tracking-wide sm:text-[13px]">
        <ShieldCheck
          aria-hidden="true"
          className="size-3.5 shrink-0 text-[#E5B87B]"
        />
        <span>{siteConfig.announcement}</span>
      </Container>
    </div>
  );
}
