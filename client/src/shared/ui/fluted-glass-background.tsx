"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";

import {
  createFlutedGlassRenderer,
  type FlutedGlassGeometryScale,
  type FlutedGlassRenderer,
} from "@/shared/lib/client";
import { IconButton } from "./icon-button";
import "./fluted-glass-background.css";

// Both controls share any explicit playback choice in the current tab.
let playbackOverride: boolean | null = null;
const motionListeners = new Set<() => void>();

function reducedMotionPreference() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)");
}

function getPaused() {
  return playbackOverride ?? reducedMotionPreference()?.matches ?? false;
}

function getPausedWithReducedMotion() {
  return Boolean(reducedMotionPreference()?.matches) || getPaused();
}

function subscribeToMotion(listener: () => void) {
  const preference = reducedMotionPreference();
  motionListeners.add(listener);
  preference?.addEventListener("change", listener);
  return () => {
    motionListeners.delete(listener);
    preference?.removeEventListener("change", listener);
  };
}

function togglePaused() {
  const defaultPaused = reducedMotionPreference()?.matches ?? false;
  const nextPaused = !(playbackOverride ?? defaultPaused);
  playbackOverride = nextPaused === defaultPaused ? null : nextPaused;
  motionListeners.forEach((listener) => listener());
}

export function FlutedGlassBackground({
  alwaysRespectReducedMotion = false,
  accentColor,
  className = "",
  canvasClassName = "",
  geometryScale = "surface",
  fallbackSrc = "/redesign/backgrounds/fluted-background.webp",
  fallbackMobileSrc = "/redesign/backgrounds/fluted-background-mobile.webp",
  motionToggleClassName = "",
  priority = false,
  showMotionToggle = false,
}: {
  alwaysRespectReducedMotion?: boolean;
  accentColor?: string;
  className?: string;
  canvasClassName?: string;
  geometryScale?: FlutedGlassGeometryScale;
  fallbackSrc?: string;
  fallbackMobileSrc?: string;
  motionToggleClassName?: string;
  priority?: boolean;
  showMotionToggle?: boolean;
}) {
  const getMotionPaused = alwaysRespectReducedMotion ? getPausedWithReducedMotion : getPaused;
  const paused = useSyncExternalStore(subscribeToMotion, getMotionPaused, () => true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<FlutedGlassRenderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const surface = canvas?.parentElement;
    if (!canvas || !surface) return;
    rendererRef.current = createFlutedGlassRenderer(canvas, surface, {
      accentColor,
      geometryScale,
      initiallyPaused: getMotionPaused(),
    });
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [accentColor, geometryScale, getMotionPaused]);

  useEffect(() => {
    rendererRef.current?.setPaused(paused);
  }, [accentColor, geometryScale, paused]);

  return (
    <>
      <div
        className={`fluted-glass-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}
        data-paused={paused}
        aria-hidden="true"
      >
        <picture className="absolute inset-0">
          <source media="(max-width: 767px)" srcSet={fallbackMobileSrc} />
          <Image
            src={fallbackSrc}
            alt=""
            fill
            loading={priority ? "eager" : undefined}
            fetchPriority={priority ? "high" : undefined}
            sizes="100vw"
            className="fluted-glass-fallback object-cover"
          />
        </picture>
        {accentColor ? (
          <span
            className="fluted-glass-fallback-tint absolute inset-0 z-1 opacity-70 mix-blend-color"
            style={{ backgroundColor: accentColor }}
          />
        ) : null}
        <canvas
          ref={canvasRef}
          className={`fluted-glass-canvas absolute inset-0 z-1 size-full ${canvasClassName}`}
        />
      </div>
      {showMotionToggle ? (
        <IconButton
          tone="dark"
          onClick={togglePaused}
          aria-label={paused ? "Resume background animation" : "Pause background animation"}
          className={motionToggleClassName}
        >
          {paused ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}
        </IconButton>
      ) : null}
    </>
  );
}
