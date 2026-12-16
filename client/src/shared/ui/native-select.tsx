import type { ComponentPropsWithRef } from "react";
import { cn } from "@/shared/lib";

type NativeSelectProps = Omit<ComponentPropsWithRef<"select">, "multiple" | "size"> & {
  containerClassName?: string;
  showChevron?: boolean;
};

/** A single-value form control with the browser's native option picker. */
export function NativeSelect({
  className,
  containerClassName,
  showChevron = true,
  ...props
}: NativeSelectProps) {
  return (
    <span className={cn("relative inline-block min-w-0", containerClassName)}>
      <select
        {...props}
        className={cn(
          "ui-focus block h-10 w-full min-w-0 cursor-pointer appearance-none rounded-full border border-border bg-white ps-3 text-base font-normal text-primary disabled:cursor-default",
          showChevron ? "pe-9 forced-colors:appearance-auto" : "pe-3",
          className,
        )}
      />
      {showChevron && (
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground forced-colors:hidden"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      )}
    </span>
  );
}
