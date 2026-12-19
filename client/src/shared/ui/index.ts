// src/shared/ui/index.ts — server-safe design-system primitives.
// Everything here renders in Server Components and imports no client-only
// dependencies such as Supabase or Radix popovers.
// Interactive chrome lives in ./client (import from "@/shared/ui/client").
export * from "./button";
export * from "./content-container";
export * from "./card-link";
export * from "./disclosure";
export * from "./icon-button";
export * from "./badge";
export * from "./section";
export * from "./section-intro";
export * from "./stat-item";
export * from "./input";
export * from "./native-select";
export * from "./switch";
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

export { PillButton, PillLink } from "./pill-link";
