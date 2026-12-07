"use client";

import Image from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  createFlutedGlassRenderer,
  type FlutedGlassGeometryScale,
  type FlutedGlassRenderer,
} from "@/shared/lib/client";
import { IconButton } from "./icon-button";
import "./fluted-glass-background.css";

export function FlutedGlassBackground({
  accentColor,
  className = "",
  canvasClassName = "",
  geometryScale = "surface",
  motionToggleClassName = "",
  priority = false,
  showMotionToggle = false,
}: {
  accentColor?: string;
  className?: string;
  canvasClassName?: string;
  geometryScale?: FlutedGlassGeometryScale;
  motionToggleClassName?: string;
  priority?: boolean;
  showMotionToggle?: boolean;
}) {
  const [paused, setPaused] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<FlutedGlassRenderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const surface = canvas?.parentElement;
    if (!canvas || !surface) return;
    rendererRef.current = createFlutedGlassRenderer(canvas, surface, {
      accentColor,
      geometryScale,
    });
    return () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [accentColor, geometryScale]);

  function togglePaused() {
    const next = !paused;
    rendererRef.current?.setPaused(next);
    setPaused(next);
  }

  return (
    <>
      <div
        className={`fluted-glass-backdrop pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}
        data-paused={paused}
        aria-hidden="true"
      >
        <Image
          src="/home-redesign/hero-background.webp"
          alt=""
          fill
          priority={priority}
          sizes="100vw"
          className="fluted-glass-fallback object-cover"
        />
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
