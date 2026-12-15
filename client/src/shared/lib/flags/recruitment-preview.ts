import "server-only";

import { isWebRedesignEnabled } from "./web-redesign";

export async function isRecruitmentPreviewEnabled(): Promise<boolean> {
  const environment = process.env.VERCEL_ENV;
  if (environment === "production" || (!environment && process.env.NODE_ENV !== "development")) {
    return false;
  }

  return isWebRedesignEnabled();
}
