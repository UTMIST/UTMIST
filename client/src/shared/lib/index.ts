// src/shared/lib/index.ts — universal platform API (safe in server and client code)
export * from "./auth/types";
export * from "./flags/types";
export * from "./validation";
export { cn } from "./utils";
export * from "./content/types";
export { createFixtureContentReader } from "./content/reader";
export { homePageSchema, type HomePageContent } from "./content/home-page";
export { sponsorsPageSchema, legacySponsorsSchema, type SponsorsPageContent, type LegacySponsorsContent } from "./content/sponsors-page";
export { SPONSORS_DISPLAY_LIMIT } from "./content/sponsors-limits";
export * from "./content/academics";
export * from "./content/academics-fixture";
export type { SiteSocialLink } from "./content/site-social-links";
