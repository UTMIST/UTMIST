import "server-only";

import { connection } from "next/server";

import { evaluateFlag } from "./server";

export async function isRecruitmentPreviewEnabled(): Promise<boolean> {
  const environment = process.env.VERCEL_ENV;
  if (environment === "production" || (!environment && process.env.NODE_ENV !== "development")) {
    return false;
  }

  await connection();
  return evaluateFlag("Recruitment-Preview");
}
