import "server-only";
import { payloadAcademicsReader, readCmsContent } from "@/shared/lib/server";
import { academicsContent, academicsDefinition } from "@/features/public-site/data/academics";

/** Academics retains local-only CMS reads pending separate hosted acceptance. */
export async function readAcademics() {
  if (process.env.NODE_ENV !== "development" || process.env.VERCEL || process.env.VERCEL_ENV) {
    return academicsContent;
  }
  return readCmsContent({
    definition: academicsDefinition,
    fallback: academicsContent,
    reader: payloadAcademicsReader,
  });
}
