import type { ComponentPropsWithRef, ReactNode } from "react";
import { cn } from "@/shared/lib";

type SwitchProps = Omit<ComponentPropsWithRef<"input">, "className" | "type" | "role" | "children"> & {
  children: ReactNode;
  className?: string;
};

export function Switch({ children, className, ...props }: SwitchProps) {
  return (
    <label className={cn("inline-flex min-h-9 w-fit cursor-pointer items-center gap-3 text-sm font-medium has-disabled:cursor-not-allowed has-disabled:opacity-60", className)}>
      <input {...props} type="checkbox" role="switch" className="peer sr-only" />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full border border-[var(--border-brand)] bg-[var(--accent)] after:absolute after:start-0.5 after:top-0.5 after:size-[18px] after:rounded-full after:bg-secondary after:content-[''] peer-checked:bg-secondary peer-checked:after:translate-x-5 peer-checked:after:bg-white rtl:peer-checked:after:-translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-secondary motion-safe:transition-colors motion-safe:duration-300 motion-safe:ease-out motion-safe:after:transition-[translate,background-color] motion-safe:after:duration-300 motion-safe:after:ease-out"
      />
      {children}
    </label>
  );
}
