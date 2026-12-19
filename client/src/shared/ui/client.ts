// src/shared/ui/client.ts — client-only chrome barrel.
// These components are "use client" and pull browser-only dependency graphs:
// Navbar reaches @/shared/lib/client (supabase-js → ESM-only `isows`),
// select/dropdown pull @radix-ui/react-select + lucide-react. Server-safe
// primitives live in ./index.ts
// (import from "@/shared/ui") so server pages never trace this graph.
export * from "./select";
export * from "./dropdown";
export * from "./web-redesign-provider";

export { default as Navbar } from "./navbar";
export { HideOnEigenAI } from "./hide-on-eigenai";
export { default as ScrollToTop } from "./scrollToTop";

export { SiteFooter } from "./site-footer";
export { default as PageScrollEffects } from "./page-scroll-effects";
export { homeMotion } from "./home-motion";
