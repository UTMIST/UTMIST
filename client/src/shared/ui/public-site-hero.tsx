import type { ReactNode } from "react";

import { cn } from "@/shared/lib";
import { ContentContainer } from "./content-container";
import { FlutedGlassBackground } from "./fluted-glass-background";
import "./public-site-hero.css";

type PublicSiteHeroProps = {
  variant?: "standard" | "immersive";
  headingId: string;
  title: ReactNode;
  contentId?: string;
  eyebrow?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
  theme?: "home" | "f2f";
};

/** The navigation overlays this surface. Minimum heights leave room for wrapping copy. */
export function PublicSiteHero({
  variant = "standard",
  headingId,
  title,
  contentId,
  eyebrow,
  description,
  actions,
  aside,
  theme = "home",
}: PublicSiteHeroProps) {
  return (
    <section
      data-public-site-hero={variant}
      data-hero-theme={theme}
      data-ui-tone="dark"
      aria-labelledby={headingId}
      className="ui-surface relative isolate overflow-hidden bg-black font-eigen-body text-white"
    >
      <FlutedGlassBackground
        geometryScale="viewport"
        accentColor={theme === "f2f" ? "#52ddac" : undefined}
        className="public-hero-backdrop"
        motionToggleClassName="public-hero-motion-toggle absolute bottom-4 right-4 z-10"
        priority
        showMotionToggle
      />
      <ContentContainer className={cn(
        "grid content-center gap-10 pt-28 pb-16 sm:gap-12 sm:pt-32 sm:pb-20 lg:pt-28 lg:pb-16",
        variant === "immersive" ? "min-h-svh" : "min-h-[clamp(24rem,38vw,34rem)]",
        aside && "lg:grid-cols-[minmax(140px,1fr)_minmax(0,760px)_minmax(140px,1fr)] lg:content-stretch lg:items-center lg:gap-8",
      )}>
        <div id={contentId} className={cn("mx-auto w-full min-w-0 max-w-[760px] text-center wrap-anywhere", aside && "lg:col-start-2 lg:row-start-1")}>
          {eyebrow && <p className="mx-auto mb-5 max-w-xl text-base leading-relaxed text-[var(--ui-copy-color)]">{eyebrow}</p>}
          <h1 id={headingId} className="text-[clamp(2rem,8.5vw,3.75rem)] leading-[1.05] tracking-[-0.045em] text-balance lg:text-[clamp(3rem,4.5vw,4.5rem)]">
            {title}
          </h1>
          {description && (
            <p className={cn("ui-section-copy mx-auto mt-7 text-pretty", variant === "immersive" && "max-w-md")}>
              {description}
            </p>
          )}
          {actions && <div className="mt-7 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">{actions}</div>}
        </div>
        {aside && <div className="lg:col-start-1 lg:row-start-1 lg:self-end">{aside}</div>}
      </ContentContainer>
    </section>
  );
}
