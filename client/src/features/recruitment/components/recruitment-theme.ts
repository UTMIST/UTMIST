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
  "font-eigen-body text-[var(--recruitment-ink)]";
