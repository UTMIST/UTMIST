import Link from "next/link";
import Image from "next/image";
import type { ButtonHTMLAttributes, ReactNode } from "react";

import { cn } from "@/shared/lib";
import { Button } from "./button";

interface PillLinkProps {
  href: string;
  children: ReactNode;
  tone?: "light" | "dark" | "accent";
  direction?: "right" | "down" | "left";
  className?: string;
  target?: "_blank";
  ariaLabel?: string;
  compact?: boolean;
  showIcon?: boolean;
}

const pillClass = (compact: boolean) => cn(
  "relative m-0 rounded-full font-medium leading-5 hover:scale-100",
  compact
    ? "h-9 gap-2 py-1 ps-3 pe-1 text-sm"
    : "h-14 min-h-14 gap-3 py-[7px] pl-6 pr-[7px] text-base",
);
const lightPill = "border-[var(--border-brand)] text-primary hover:bg-[var(--surface-hover)]";

function PillIcon({ compact, children }: { compact: boolean; children: ReactNode }) {
  return (
    <span aria-hidden="true" className={cn(
      "relative flex shrink-0 items-center justify-center rounded-full bg-[var(--pill-link-accent,var(--secondary))] text-white",
      compact ? "size-7" : "size-10",
    )}>
      {children}
    </span>
  );
}

function PillArrow({ compact, direction }: { compact: boolean; direction: NonNullable<PillLinkProps["direction"]> }) {
  return <Image src="/redesign/cta-arrow.svg" alt="" width={20} height={20} className={cn(compact ? "size-4" : "size-5", direction === "down" && "rotate-90", direction === "left" && "rotate-180")} />;
}

export function PillButton({
  children,
  icon,
  className,
  compact = false,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { compact?: boolean; icon?: ReactNode }) {
  return (
    <Button {...props} variant="outline" size="sm" data-ui-tone="light"
      className={cn(pillClass(compact), lightPill, className)}>
      {children}
      {icon !== null && <PillIcon compact={compact}>{icon ?? <PillArrow compact={compact} direction="right" />}</PillIcon>}
    </Button>
  );
}

/** Shared CTA sizing with an optional secondary-colour arrow circle. */
export function PillLink({
  href,
  children,
  tone = "light",
  direction = "right",
  className,
  target,
  ariaLabel,
  compact = false,
  showIcon = true,
}: PillLinkProps) {
  // Native fragment navigation moves keyboard focus to a focusable target.
  const LinkElement = target || href.startsWith("#") ? "a" : Link;
  const arrow = showIcon ? (
    <PillIcon compact={compact}><PillArrow compact={compact} direction={direction} /></PillIcon>
  ) : null;

  return (
    <Button asChild variant="outline" size="sm" data-ui-tone={tone === "dark" ? "dark" : "light"}
      className={cn(
        pillClass(compact),
        tone === "dark"
          ? "border-[var(--border-on-dark)] bg-transparent text-white hover:border-[var(--brand-lilac)] hover:bg-[var(--surface-hover-dark)]"
          : lightPill,
        tone === "accent" && "bg-[var(--accent)]",
        !showIcon && (compact ? "px-3" : "px-6"),
        showIcon && direction === "left" && (compact ? "ps-1 pe-3" : "pl-[7px] pr-6"),
        className,
      )}>
      <LinkElement
        href={href}
        target={target}
        rel={target ? "noopener noreferrer" : undefined}
        aria-label={ariaLabel}
      >
        {direction === "left" && arrow}
        {children}
        {direction !== "left" && arrow}
      </LinkElement>
    </Button>
  );
}
