import "server-only";

import { connection } from "next/server";

import { evaluateFlag } from "../flags/server";
import type { ContentDefinition, ContentReader } from "./types";

interface CmsContentOptions<T> {
  definition: ContentDefinition<T>;
  fallback: T;
  reader: ContentReader;
  fallbackOnError?: "local" | "always";
}

/**
 * Select the standard CMS-backed content source.
 *
 * Local development and Vercel Preview may opt in through `CMS-Access`.
 * Production and every other environment always retain the supplied fallback.
 * Eligible requests stay dynamic so flag changes and published edits are
 * observed without rebuilding or redeploying.
 */
export async function readCmsContent<T>({
  definition,
  fallback,
  reader,
  fallbackOnError,
}: CmsContentOptions<T>): Promise<T> {
  const isLocalDevelopment =
    process.env.NODE_ENV === "development" &&
    !process.env.VERCEL &&
    !process.env.VERCEL_ENV;
  const isHostedPreview = process.env.VERCEL_ENV === "preview";

  if (!isLocalDevelopment && !isHostedPreview) return fallback;

  await connection();
  if (!(await evaluateFlag("CMS-Access"))) return fallback;

  const result = await reader.read(definition);
  if (result.status === "found") return result.content;

  if (!fallbackOnError || (isHostedPreview && fallbackOnError === "local")) {
    throw new Error(`Published CMS content for ${definition.key} failed: ${result.status === "missing" ? "missing" : result.reason}`);
  }

  console.warn("Using bundled page content after a CMS read failed", {
    page: definition.key,
    reason: result.status === "missing" ? "missing" : result.reason,
  });
  return fallback;
}
