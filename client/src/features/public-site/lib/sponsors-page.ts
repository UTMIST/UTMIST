import "server-only";

import { sponsorsPageSchema } from "@/shared/lib";
import { payloadSponsorsPageReader, readCmsContent } from "@/shared/lib/server";
import staticContent from "@/features/public-site/data/sponsors-redesign.json";

export function readSponsorsPage() {
  return readCmsContent({
    definition: { key: "sponsors", schema: sponsorsPageSchema },
    fallback: sponsorsPageSchema.parse(staticContent),
    reader: payloadSponsorsPageReader,
  });
}
