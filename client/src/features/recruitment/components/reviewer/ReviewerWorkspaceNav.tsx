"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  { href: "/applicants", label: "Applications" },
  { href: "/applicants/positions", label: "Positions" },
] as const;

export function ReviewerWorkspaceNav({ positionsAuthorized = false }: { positionsAuthorized?: boolean }) {
  const pathname = usePathname();
  const current = pages.find(({ href }) => href === pathname);
  if (!current || (pathname === pages[1].href ? !positionsAuthorized : positionsAuthorized)) return null;

  return (
    <div className="px-5 pt-4 lg:z-10 lg:col-start-2 lg:row-start-1 lg:w-fit lg:px-9 xl:px-[68px]">
      <nav
        aria-label="Reviewer workspace"
        className="relative inline-grid grid-cols-2 rounded-full border border-[var(--border-brand)] bg-[var(--accent)] p-1"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-1 start-1 w-[calc(50%-0.25rem)] rounded-full bg-secondary motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
          style={{ transform: current === pages[1] ? "translateX(100%)" : "translateX(0)" }}
        />
        {pages.map(({ href, label }) => {
          const selected = href === current.href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={selected ? "page" : undefined}
              className={"ui-focus relative flex min-h-11 items-center justify-center rounded-full px-4 text-sm font-medium motion-safe:transition-colors sm:text-base " +
                (selected ? "text-white" : "text-secondary")}
            >
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
