import type { CSSProperties } from "react";

/** Recruitment palette from the application and reviewer frames in Figma. */
export const recruitmentTheme = {
  "--recruitment-surface": "#ecebfe",
  "--recruitment-ink": "#171735",
  "--recruitment-muted": "#54546b",
  "--recruitment-border": "#b8b8d3",
  "--recruitment-rule": "#cdcce9",
  "--recruitment-blue": "#051a86",
  "--recruitment-action": "#000dff",
  "--recruitment-pill": "#d9dafa",
  "--recruitment-teal": "#00637a",
} as CSSProperties;

export const recruitmentTypography =
  "font-eigen-body text-[var(--recruitment-ink)] [&_h1]:font-eigen-body [&_h2]:font-eigen-body [&_h3]:font-eigen-body [&_h1]:font-medium! [&_h2]:font-medium! [&_h3]:font-medium!";

// Only the legacy mobile navbar is fixed. The redesigned navbar occupies its own row.
export const reviewerNavOffset = "max-[769px]:[.mobile-navbar~&]:mt-15";
