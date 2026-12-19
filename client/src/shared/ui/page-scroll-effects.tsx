"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef, type CSSProperties } from "react";

import { homeMotion } from "./home-motion";
import { createHomeScrollEffects } from "./home-scroll-effects";
import "./scroll-effects.css";

const motionVariables = {
  "--home-reveal-duration": `${homeMotion.revealMs}ms`,
  "--home-motion-ease": homeMotion.ease,
  "--home-reveal-desktop-distance": `${homeMotion.distance}px`,
  "--home-reveal-mobile-distance": `${homeMotion.mobileDistance}px`,
  "--home-wave-spread": `${homeMotion.waveSpreadMs}ms`,
  "--home-wave-line": `${homeMotion.waveLineMs}ms`,
  "--home-wave-fade": `${homeMotion.waveFadeMs}ms`,
} as CSSProperties;

/** Shared enhancement for the page's server-rendered sections and cards. */
export default function PageScrollEffects({ children, ...props }: Omit<ComponentPropsWithoutRef<"main">, "style">) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (root.current) return createHomeScrollEffects(root.current);
  }, []);

  return <main {...props} ref={root} data-page-scroll-effects style={motionVariables}>{children}</main>;
}
