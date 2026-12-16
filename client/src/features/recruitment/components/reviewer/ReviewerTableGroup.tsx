import Image from "next/image";
import Link from "next/link";
import { useId, type ReactNode } from "react";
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
      <div className="overflow-x-auto rounded-[10px] border border-border">
        <table
          aria-label={title + " " + itemName}
          className={cn("reviewer-table w-full divide-y divide-border text-left text-base", className)}
        >
          {children}
        </table>
      </div>
    </section>
  );
}

export function ReviewerTableLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="ui-focus flex items-center justify-between gap-3 rounded-full border border-[var(--recruitment-border)] bg-[var(--recruitment-pill)] py-[5px] pr-[5px] pl-3 hover:bg-[var(--surface-hover)]"
    >
      View <Image src="/recruitment/view-arrow.svg" width={24} height={24} alt="" />
    </Link>
  );
}
