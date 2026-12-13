import { z } from "zod";

import { normalizePublishedRecordLink } from "./links.ts";
import { sponsorAssetsBySource } from "./page-assets.ts";

const copy = z.string().trim().min(1);
export const legacySponsorsSchema = z.object({
  introduction: z.object({ heading: copy, description: copy }),
  sponsors: z.object({ contactHeading: copy, contactDescription: copy, contactEmail: z.string().email() }),
  sponsorshipPackages: z.array(z.object({
    name: copy,
    price: z.number().nonnegative(),
    benefits: z.array(z.object({ benefit: copy })).nullish(),
  })).min(1),
});
export type LegacySponsorsContent = z.infer<typeof legacySponsorsSchema>;
const destination = z.string().transform((value) => normalizePublishedRecordLink(value))
  .pipe(z.string());

const partner = z.object({
  name: copy,
  _status: z.literal("published"),
  website: z.unknown(),
  logo: z.unknown(),
});

const media = z.object({
  _status: z.literal("published"),
  kind: z.literal("image"),
  source: copy,
  altText: z.string().nullish(),
});

function resolveLogo(value: unknown) {
  const record = media.safeParse(value);
  if (!record.success) return undefined;
  const { source, altText } = record.data;
  if (Object.hasOwn(sponsorAssetsBySource, source)) {
    return { asset: sponsorAssetsBySource[source as keyof typeof sponsorAssetsBySource], altText };
  }
  const src = normalizePublishedRecordLink(source);
  return src?.startsWith("/") || src?.startsWith("https://") ? { src, altText } : undefined;
}

export const sponsorsPageSchema = z.object({
  introduction: z.object({ heading: copy, description: copy }),
  sponsors: z.object({
    heroHeading: copy,
    heroDescription: copy,
    sponsorButtonLabel: copy,
    networkHeading: copy,
    networkDescription: copy,
    optionsHeading: copy,
    optionGroups: z.array(z.object({
      id: z.string().nullish(),
      name: copy,
      benefits: z.array(z.object({ id: z.string().nullish(), benefit: copy })).min(1),
    })).min(1),
    flexibleHeading: copy,
    flexibleDescription: copy,
    learnMoreHeading: copy,
    relatedLinks: z.array(z.object({ id: z.string().nullish(), label: copy, href: destination })).min(1),
    contactHeading: copy,
    contactDescription: copy,
    contactEmail: z.string().email(),
    contactButtonLabel: copy,
  }),
  partners: z.array(z.object({ id: z.string().nullish(), partner: z.unknown() })).nullish()
    .transform((placements) => (placements ?? []).flatMap(({ id, partner: value }) => {
      const record = partner.safeParse(value);
      if (!record.success) return [];
      const { name, website, logo } = record.data;
      return [{ id, name, href: normalizePublishedRecordLink(website, false), logo: resolveLogo(logo) }];
    })),
});

export type SponsorsPageContent = z.infer<typeof sponsorsPageSchema>;
