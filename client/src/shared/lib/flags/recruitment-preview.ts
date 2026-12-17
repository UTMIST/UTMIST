import "server-only";

import { cache } from "react";
import { evaluateFlag } from "./server";
import { isWebRedesignEnabled } from "./web-redesign";

function isPreviewEnvironment() {
  const environment = process.env.VERCEL_ENV;
  return environment === "preview" ||
    (environment !== "production" && process.env.NODE_ENV === "development");
}

// The website redesign and database recruitment preview roll out independently.
export const isRecruitmentPreviewEnabled = cache(async () =>
  isPreviewEnvironment() && evaluateFlag("MISTMatch"),
);

export async function isRecruitmentDemoEnabled() {
  return isPreviewEnvironment() && isWebRedesignEnabled();
}
