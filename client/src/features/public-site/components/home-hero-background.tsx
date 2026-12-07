import { FlutedGlassBackground } from "@/shared/ui";

/** Only the backdrop moves; the hero's content stays stationary. */
export default function HomeHeroBackground() {
  return (
    <FlutedGlassBackground
      className="home-hero-backdrop"
      canvasClassName="home-hero-canvas"
      motionToggleClassName="home-hero-motion-toggle absolute bottom-4 right-20 z-10 motion-reduce:hidden"
      priority
      showMotionToggle
    />
  );
}
