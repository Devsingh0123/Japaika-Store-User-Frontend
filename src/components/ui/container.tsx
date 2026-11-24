import type { ElementType, HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ContainerProps extends HTMLAttributes<HTMLElement> {
  as?: ElementType;
  children: ReactNode;
}

function Container({
  as: Component = "div",
  className,
  children,
  ...props
}: ContainerProps) {
  return (
    <Component
      data-slot="container"
      className={cn(
        "mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-8 xl:px-12",
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

export { Container };
