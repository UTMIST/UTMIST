// src/shared/ui/index.ts — server-safe design-system primitives.
// Everything here renders in Server Components and imports no client-only
// dependencies (no supabase, no radix popovers, no lucide).
// Interactive chrome lives in ./client (import from "@/shared/ui/client").
export * from "./button";
export * from "./content-container";
export * from "./card-link";
export * from "./icon-button";
export * from "./badge";
export * from "./section";
export * from "./section-intro";
export * from "./input";
export * from "./native-select";
export * from "./textarea";
export * from "./eigenai-lockup";
export * from "./eigenai-wordmark";
export * from "./eigenai-concentric-rings";
export * from "./eigenai-lambda-symbol";
export * from "./eigenai-event-artwork";
export * from "./fluted-glass-background";
export * from "./public-site-hero";

export { default as Footer } from "./footer";
export { default as HeroSection } from "./heroSection";

export { PillLink } from "./pill-link";
