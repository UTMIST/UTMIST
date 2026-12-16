import { useId, type ReactNode } from "react";
import { PillLink } from "@/shared/ui";
import { cn } from "@/shared/lib";

export function ReviewerTableGroup({
  title,
  count,
  itemName,
  className,
  children,
}: {
  title: string;
  count: number;
  itemName: "applications" | "positions";
  className?: string;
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
        itemName === "positions" && "lg:overflow-visible",
      )}>
        <table
          aria-label={title + " " + itemName}
          className={cn("reviewer-table w-full text-left text-base",
            itemName === "positions"
              ? "reviewer-positions-table border-separate border-spacing-0"
              : "divide-y divide-border",
            className,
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
    <PillLink compact href={href} ariaLabel={label}>View</PillLink>
  );
}
