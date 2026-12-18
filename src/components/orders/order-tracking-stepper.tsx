import {
  Check,
  ClipboardCheck,
  Home,
  Package,
  Settings2,
  Truck,
  type LucideIcon,
} from "lucide-react";
import {
  getOrderTrackingSteps,
  type OrderTrackingStepKey,
} from "@/lib/checkout-helpers";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types/order";

const STEP_ICONS: Record<OrderTrackingStepKey, LucideIcon> = {
  confirmed: ClipboardCheck,
  processing: Settings2,
  packed: Package,
  shipped: Truck,
  delivered: Home,
};

const STATE_SR_LABEL = {
  completed: "Completed",
  current: "Current step",
  upcoming: "Upcoming",
} as const;

export interface OrderTrackingStepperProps {
  status: OrderStatus;
  className?: string;
}

/**
 * Responsive 5-stage fulfillment progress stepper built from existing order
 * statuses only (no timestamps). Renders a horizontal connected bar on sm+ and
 * a compact vertical timeline on mobile using a single semantic list.
 */
export function OrderTrackingStepper({
  status,
  className,
}: OrderTrackingStepperProps) {
  const steps = getOrderTrackingSteps(status);

  if (!steps) {
    return null;
  }

  const isFullyDelivered = status === "delivered";

  return (
    <nav
      aria-label="Order progress"
      className={cn("border-t border-border/70 pt-6", className)}
    >
      <ol className="flex flex-col sm:grid sm:grid-cols-5">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          const isCompleted = step.state === "completed";
          const isCurrent = step.state === "current";
          const isEdgeDone = isCompleted;
          const StepIcon =
            isCompleted || (isCurrent && isFullyDelivered)
              ? Check
              : STEP_ICONS[step.key];

          return (
            <li
              key={step.key}
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "relative flex items-center gap-3.5 sm:flex-col sm:items-center sm:gap-2.5 sm:text-center",
                !isLast && "pb-6 sm:pb-0"
              )}
            >
              {/* Connecting track (vertical on mobile, horizontal on sm+) */}
              {!isLast ? (
                <>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute top-10 bottom-0 left-5 w-0.5 -translate-x-1/2 rounded-full sm:hidden",
                      isEdgeDone ? "bg-success" : "bg-border"
                    )}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none hidden h-0.5 rounded-full sm:absolute sm:top-5 sm:right-[calc(-50%+1.5rem)] sm:left-[calc(50%+1.5rem)] sm:block sm:-translate-y-1/2",
                      isEdgeDone ? "bg-success" : "bg-border"
                    )}
                  />
                </>
              ) : null}

              {/* Step Node */}
              <span
                aria-hidden="true"
                className={cn(
                  "relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                  isCompleted
                    ? "border-success bg-success text-success-foreground shadow-xs"
                    : isCurrent && isFullyDelivered
                      ? "border-success bg-success text-success-foreground ring-4 ring-success/15"
                      : isCurrent
                        ? "border-primary bg-primary text-primary-foreground ring-4 ring-gold/30"
                        : "border-border bg-surface-subtle text-muted-foreground/65"
                )}
              >
                <StepIcon className="size-4.5" strokeWidth={isCompleted ? 2.25 : 1.9} />
              </span>

              {/* Step Label & Screen-Reader Status */}
              <span className="flex flex-col sm:px-1.5">
                <span
                  className={cn(
                    "text-sm leading-snug sm:text-xs sm:leading-tight",
                    isCurrent
                      ? isFullyDelivered
                        ? "font-semibold text-success"
                        : "font-semibold text-foreground"
                      : isCompleted
                        ? "font-medium text-foreground"
                        : "font-normal text-muted-foreground"
                  )}
                >
                  {step.label}
                </span>
                <span className="sr-only">
                  {" "}
                  — {STATE_SR_LABEL[step.state]}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
