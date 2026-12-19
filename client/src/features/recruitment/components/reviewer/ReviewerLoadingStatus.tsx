import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/shared/lib";

export function ReviewerLoadingStatus({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="status" className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
      <LoaderCircle aria-hidden="true" className="size-4 shrink-0 text-secondary motion-safe:animate-spin" />
      {children}
    </p>
  );
}

export function ReviewerAccessLoading({ positions = false }: { positions?: boolean } = {}) {
  return (
    <div data-reviewer-view={positions ? "positions" : "applications"}
      className="px-5 py-8 lg:col-start-2 lg:row-start-2 lg:px-9 xl:px-[68px]">
      <ReviewerLoadingStatus>Checking department access…</ReviewerLoadingStatus>
    </div>
  );
}
