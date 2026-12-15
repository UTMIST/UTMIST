import { z } from "zod";

import { normalizePublishedRecordLink } from "./links.ts";
import { sponsorAssetsBySource } from "./page-assets.ts";
import { SPONSORS_DISPLAY_LIMIT } from "./sponsors-limits.ts";

const copy = z.string().trim().min(1);
const optionalCopy = z.string().nullish().transform(value => value?.trim() ?? "");
export const legacySponsorsSchema = z.object({
  introduction: z.object({ heading: copy, description: copy }),
  sponsors: z.object({ contactHeading: copy, contactDescription: copy, contactEmail: z.string().trim().email() }),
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

const redesignedSponsorsSchema = z.object({
  introduction: z.object({ heading: copy, description: copy }),
  sponsors: z.object({
    heroHeading: copy,
    heroDescription: copy,
    sponsorButtonLabel: copy,
    networkHeading: optionalCopy,
    networkDescription: optionalCopy,
    optionsHeading: copy,
    optionGroups: z.array(z.object({
      id: z.string().nullish(),
      name: copy,
      benefits: z.array(z.object({ id: z.string().nullish(), benefit: copy })).min(1),
    })).min(1),
    flexibleHeading: optionalCopy,
    flexibleDescription: optionalCopy,
    learnMoreHeading: optionalCopy,
    relatedLinks: z.array(z.object({ id: z.string().nullish(), label: copy, href: destination })).nullish().transform(value => value ?? []),
    contactHeading: copy,
    contactDescription: copy,
    contactEmail: z.string().trim().email(),
    contactButtonLabel: copy,
  }).superRefine((value, ctx) => {
    if (!value.relatedLinks.length) return;
    for (const field of ["flexibleHeading", "flexibleDescription", "learnMoreHeading"] as const) {
      if (!value[field]) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [field], message: "Required when related links are provided" });
    }
  }),
  partners: z.array(z.object({ id: z.string().nullish(), partner: z.unknown() })).nullish()
    .transform((placements) => (placements ?? []).flatMap(({ id, partner: value }) => {
      const record = partner.safeParse(value);
      if (!record.success) return [];
      const { name, website, logo } = record.data;
      return [{ id, name, href: normalizePublishedRecordLink(website, false), logo: resolveLogo(logo) }];
    })),
});

function validateNetwork(value: { partners?: unknown[] | null; sponsors: { networkHeading: string; networkDescription: string } }, ctx: z.RefinementCtx) {
  if (!value.partners?.length) return;
  for (const field of ["networkHeading", "networkDescription"] as const) {
    if (!value.sponsors[field]) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sponsors", field], message: "Required when sponsors are selected" });
  }
}

export const sponsorsPageSchema = redesignedSponsorsSchema.superRefine(validateNetwork);

/** Validate both layouts before publishing, using unresolved editor relationships. */
export const sponsorsPagePublishSchema = legacySponsorsSchema
  .and(redesignedSponsorsSchema.omit({ partners: true }))
  .and(z.object({
    partners: z.array(z.object({ partner: z.unknown().refine(value => value != null, "Select a partner") }))
      .max(SPONSORS_DISPLAY_LIMIT).nullish(),
  }))
  .superRefine(validateNetwork);

export type SponsorsPageContent = z.infer<typeof sponsorsPageSchema>;
