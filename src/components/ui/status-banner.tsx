import type { ReactNode } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

const statusBannerVariants = cva(
  "flex items-start gap-3 rounded-lg border px-4 py-3.5 text-sm",
  {
    variants: {
      variant: {
        info: "border-border bg-surface-subtle text-foreground",
        success: "border-success/25 bg-success-soft text-success",
        warning: "border-warning/30 bg-warning-soft text-warning",
        error: "border-destructive/25 bg-destructive-soft text-destructive",
      },
    },
    defaultVariants: {
      variant: "info",
    },
  }
);

const bannerIcons = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
} as const;

export interface StatusBannerProps
  extends VariantProps<typeof statusBannerVariants> {
  title?: string;
  children: ReactNode;
  className?: string;
}

function StatusBanner({
  variant = "info",
  title,
  children,
  className,
}: StatusBannerProps) {
  const resolvedVariant = variant ?? "info";
  const Icon = bannerIcons[resolvedVariant];
  const role = resolvedVariant === "error" ? "alert" : "status";

  return (
    <div
      role={role}
      data-slot="status-banner"
      className={cn(statusBannerVariants({ variant: resolvedVariant }), className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        {title ? <p className="font-medium leading-snug">{title}</p> : null}
        <div className="text-sm leading-relaxed opacity-90">{children}</div>
      </div>
    </div>
  );
}

export { StatusBanner };
