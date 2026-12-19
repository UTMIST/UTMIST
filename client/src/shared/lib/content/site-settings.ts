import "server-only";

import { cache } from "react";
import { z } from "zod";
import { readCmsContent } from "./cms";
import { normalizePublishedRecordLink } from "./links";
import { createContentReader } from "./reader";
import { defaultSocialLinks } from "./site-social-links";

const siteSettingsKey = "site-settings";
const socialLinksSchema = z.object({
  socialLinks: z.array(z.object({
    label: z.string().trim().min(1),
    url: z.string().transform((url) => normalizePublishedRecordLink(url, false)).pipe(z.string()),
  })).nullish(),
}).transform(({ socialLinks }) => socialLinks ?? []);

const payloadSiteSettingsReader = createContentReader(async () => {
  const [{ getPayload }, { default: config }] = await Promise.all([
    import("payload"), import("@payload-config"),
  ]);
  const payload = await getPayload({ config });
  const settings = await payload.findGlobal({
    slug: siteSettingsKey,
    draft: false,
    overrideAccess: false,
    depth: 0,
    select: { _status: true, socialLinks: true },
  });
  return settings?._status === "published" ? settings : null;
});

// The footer and Careers share one snapshot of Site settings per request.
export const readSiteSocialLinks = cache(() =>
  readCmsContent({
    definition: { key: siteSettingsKey, schema: socialLinksSchema },
    fallback: defaultSocialLinks,
    reader: payloadSiteSettingsReader,
    fallbackOnError: "always",
  }),
);
