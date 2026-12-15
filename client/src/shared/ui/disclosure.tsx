import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib";

type DisclosureProps = ComponentProps<"details"> & {
  label: string;
  summaryClassName?: string;
  indicator?: "chevron" | "plus";
  indicatorClassName?: string;
};

export function Disclosure({
  label,
  className,
  summaryClassName,
  indicator = "chevron",
  indicatorClassName,
  children,
  ...props
}: DisclosureProps) {
  return (
    <details {...props} className={cn("group/disclosure", className)}>
      <summary className={cn(
        "ui-disclosure-summary ui-focus flex cursor-pointer list-none items-center justify-between gap-4",
        summaryClassName,
      )}>
        <span className="min-w-0 wrap-anywhere">{label}</span>
        {indicator === "plus" ? (
          <span aria-hidden="true" className={cn(
            "shrink-0 text-2xl leading-5 group-open/disclosure:rotate-45",
            indicatorClassName,
          )}>+</span>
        ) : (
          <ChevronDown aria-hidden="true" className={cn(
            "size-5 shrink-0 group-open/disclosure:rotate-180",
            indicatorClassName,
          )} />
        )}
      </summary>
      {children}
    </details>
  );
}
