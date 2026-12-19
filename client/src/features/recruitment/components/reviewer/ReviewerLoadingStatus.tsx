import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { cn } from "@/shared/lib";

export function ReviewerLoadingStatus({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="status" className={cn("reviewer-loading-status flex items-center gap-2 text-sm text-muted-foreground", className)}>
      <LoaderCircle aria-hidden="true" className="size-4 shrink-0 text-secondary motion-safe:animate-spin" />
      {children}
    </p>
  );
}
