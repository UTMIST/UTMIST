import "server-only";

import { SPONSORS_DISPLAY_LIMIT, sponsorsPageSchema, legacySponsorsSchema } from "@/shared/lib";
import { payloadSponsorsPageReader, readCmsContent } from "@/shared/lib/server";
import staticContent from "@/features/public-site/data/sponsors-redesign.json";
import staticPackages from "@/assets/sponsors.json";
import { staticHomeSponsorItems } from "@/features/public-site/data/home-page";

const staticSponsorsRoster = staticHomeSponsorItems.slice(0, SPONSORS_DISPLAY_LIMIT).map((item) => ({
  id: undefined,
  name: item.alt.replace(/ Logo$/, ""),
  href: item.href,
  logo: "asset" in item ? { asset: item.asset, altText: item.alt } : { src: item.src, altText: item.alt },
}));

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
    fallback: {
      ...sponsorsPageSchema.parse(staticContent),
      partners: staticSponsorsRoster,
    },
    reader: payloadSponsorsPageReader,
  });
}
