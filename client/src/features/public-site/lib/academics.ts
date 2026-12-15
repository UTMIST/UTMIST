import "server-only";
import { payloadAcademicsReader, readCmsContent } from "@/shared/lib/server";
import { academicsContent, academicsDefinition } from "@/features/public-site/data/academics";

export function readAcademics() {
  return readCmsContent({
    definition: academicsDefinition,
    fallback: academicsContent,
    reader: payloadAcademicsReader,
    fallbackOnError: "always",
  });
}
