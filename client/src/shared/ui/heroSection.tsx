"use client";

import type { ReactNode } from "react";
import { PublicSiteHero } from "./public-site-hero";
import { useWebRedesign } from "./web-redesign-provider";

interface HeroSectionProps {
  title: string;
  subtitle: ReactNode;
}

/** Bridge for pages that still ship both versions of the site. */
export default function HeroSection({ title, subtitle }: HeroSectionProps) {
  if (useWebRedesign()) {
    return (
      <div className="pb-[calc(var(--ui-section-gap)/2)]">
        <PublicSiteHero headingId="page-heading" title={title} description={subtitle} />
      </div>
    );
  }

  return (
    <div data-hero-theme="neutral" className="flex flex-col justify-center items-center pt-32 pb-24 md:pt-24 md:pb-16 px-8 max-w-[1050px] mx-auto text-center">
      <h1
        className="text-5xl font-bold mb-2 bg-clip-text text-transparent leading-[1.5]"
        style={{
          background: "var(--gradient-bl1)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          fontFamily: "var(--system-font)",
        }}
      >
        {title}
      </h1>
      <p className="text-base font-extralight text-[var(--muted-foreground)] font-sans max-w-[768px] mx-auto mb-4 px-8">
        {subtitle}
      </p>
    </div>
  );
}
