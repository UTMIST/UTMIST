import { FlutedGlassBackground } from "@/shared/ui";

/** Only the backdrop moves; the hero's content stays stationary. */
export default function HomeHeroBackground() {
  return (
    <FlutedGlassBackground
      className="home-hero-backdrop"
      canvasClassName="home-hero-canvas"
      geometryScale="viewport"
      motionToggleClassName="home-hero-motion-toggle absolute bottom-4 right-4 z-10"
      priority
      showMotionToggle
    />
  );
}
