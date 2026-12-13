import "server-only";

import { sponsorsPageSchema, legacySponsorsSchema } from "@/shared/lib";
import { payloadSponsorsPageReader, readCmsContent } from "@/shared/lib/server";
import staticContent from "@/features/public-site/data/sponsors-redesign.json";
import staticPackages from "@/assets/sponsors.json";

export function readLegacySponsorsPage() {
  return readCmsContent({
    definition: { key: "sponsors", schema: legacySponsorsSchema },
    fallback: { introduction: staticContent.introduction, sponsors: {
      contactHeading: "Get in touch with us right here",
      contactDescription: "If you have any questions, feel free to reach us here and we will schedule a call with you as soon as possible.",
      contactEmail: "utorontomist@gmail.com",
    }, sponsorshipPackages: staticPackages.map(({ category, price, perks }) => ({
      name: category, price: Number(price), benefits: perks.map(benefit => ({ benefit })),
    })) },
    reader: payloadSponsorsPageReader,
  });
}

export function readSponsorsPage() {
  return readCmsContent({
    definition: { key: "sponsors", schema: sponsorsPageSchema },
    fallback: sponsorsPageSchema.parse(staticContent),
    reader: payloadSponsorsPageReader,
  });
}
