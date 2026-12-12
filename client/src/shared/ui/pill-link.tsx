import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";

import { cn } from "@/shared/lib";
import { Button } from "./button";

interface PillLinkProps {
  href: string;
  children: ReactNode;
  tone?: "light" | "dark";
  className?: string;
  target?: "_blank";
  ariaLabel?: string;
}

/** Shared CTA sizing and secondary-colour arrow circle on every surface. */
export function PillLink({
  href,
  children,
  tone = "light",
  className,
  target,
  ariaLabel,
}: PillLinkProps) {
  const content = (
    <>
      {children}
      <span aria-hidden="true" className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary">
        <Image src="/redesign/cta-arrow.svg" alt="" width={20} height={20} className="size-5" />
      </span>
    </>
  );
  const destination = target ? (
    <a href={href} target={target} rel="noopener noreferrer" aria-label={ariaLabel}>
      {content}
    </a>
  ) : (
    <Link href={href} aria-label={ariaLabel}>
      {content}
    </Link>
  );

  return (
    <Button asChild variant="outline" size="sm" data-ui-tone={tone}
      className={cn(
        "relative m-0 h-14 min-h-14 gap-3 rounded-full py-[7px] pl-6 pr-[7px] text-base font-medium leading-5 hover:scale-100",
        tone === "dark"
          ? "border-[var(--border-on-dark)] bg-transparent text-white hover:border-[var(--brand-lilac)] hover:bg-[var(--surface-hover-dark)]"
          : "border-[var(--border-brand)] text-primary hover:bg-[var(--surface-hover)]",
        className,
      )}>
      {destination}
    </Button>
  );
}
