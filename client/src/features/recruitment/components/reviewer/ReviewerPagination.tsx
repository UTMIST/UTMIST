import { Fragment } from "react";
import { Button } from "@/shared/ui";

export function ReviewerPagination({ label, page, pages, onPageChange }: {
  label: string;
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
}) {
  if (pages < 2) return null;

  const first = pages <= 6 || page <= 3 ? 1 : Math.min(page - 1, pages - 3);
  const last = pages <= 6 || page >= pages - 2 ? pages : Math.max(page + 1, 4);
  const visiblePages = Array.from(new Set([
    1, ...Array.from({ length: last - first + 1 }, (_, index) => first + index), pages,
  ]));

  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-center gap-x-0.5 gap-y-1 sm:gap-x-1">
      <span role="status" className="sr-only">Page {page} of {pages}</span>
      {visiblePages.map((number, index) => (
        <Fragment key={number}>
          {index > 0 && number > visiblePages[index - 1] + 1 && (
            <span aria-hidden="true" className="px-0.5 text-muted-foreground">…</span>
          )}
          <Button type="button" variant="outline" size="icon" aria-label={`Page ${number}`}
            aria-current={number === page ? "page" : undefined}
            className="h-11 w-auto min-w-11 rounded-full border-[var(--border-brand)] px-2 tabular-nums hover:scale-100 hover:bg-[var(--surface-hover)] aria-[current=page]:border-secondary aria-[current=page]:bg-secondary aria-[current=page]:text-white sm:h-9 sm:min-w-9 pointer-coarse:h-11 pointer-coarse:min-w-11"
            onClick={() => { if (number !== page) onPageChange(number); }}>
            {number}
          </Button>
        </Fragment>
      ))}
    </nav>
  );
}
