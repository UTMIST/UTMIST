import { useId, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { IconButton } from "@/shared/ui";
import { cn } from "@/shared/lib";

export function ReviewerTableGroup({
  title,
  count,
  itemName,
  children,
}: {
  title: string;
  count: number;
  itemName: "applications" | "positions";
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="space-y-2.5">
      <h2 id={titleId} className="reviewer-card-heading flex items-center gap-3">
        {title}
        <span
          aria-label={count + " " + itemName}
          className="min-w-[34px] rounded-full border border-[var(--recruitment-rule)] bg-[var(--recruitment-pill)] px-2 py-0.5 text-center text-sm font-medium text-[var(--recruitment-blue)]"
        >
          {count}
        </span>
      </h2>
      <div className={cn(
        "overflow-x-auto rounded-[10px] border border-border",
        itemName === "positions" && "min-[1180px]:overflow-visible",
      )}>
        <table
          aria-label={title + " " + itemName}
          className={cn("reviewer-table w-full text-left text-base min-[1180px]:table-fixed",
            itemName === "positions"
              ? "reviewer-positions-table min-[1180px]:border-separate min-[1180px]:border-spacing-0"
              : "reviewer-applications-table divide-y divide-border",
          )}
        >
          {children}
        </table>
      </div>
    </section>
  );
}

export function ReviewerTableLink({ href, label }: { href: string; label: string }) {
  return (
    <IconButton asChild aria-label={label}>
      <Link href={href} title={label}>
        <ArrowRight aria-hidden="true" />
      </Link>
    </IconButton>
  );
}
