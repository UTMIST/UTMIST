import Link from "next/link";
import { cn } from "@/shared/lib";

const pages = [
  { key: "applications", href: "/applicants", label: "Applications" },
  { key: "positions", href: "/applicants/positions", label: "Positions" },
] as const;

export function ReviewerWorkspaceNav({
  current,
  className,
}: {
  current?: (typeof pages)[number]["key"];
  className?: string;
}) {
  return (
    <nav
      aria-label="Reviewer workspace"
      className={cn("inline-flex flex-wrap gap-1 rounded-full border border-[var(--border-brand)] bg-[var(--accent)] p-1", className)}
    >
      {pages.map(({ key, href, label }) => (
        <Link
          key={key}
          href={href}
          aria-current={current === key ? "page" : undefined}
          className={cn(
            "ui-focus inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium sm:text-base",
            current === key ? "bg-secondary text-white" : "text-secondary hover:bg-white",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
