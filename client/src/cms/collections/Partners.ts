import type { CollectionConfig } from "payload";

import { cmsEditor, hideWithoutCmsRole, publishedOrCmsEditor } from "../access.ts";
import { validateRecordWebsite, validateSlug } from "../fields.ts";

export const Partners: CollectionConfig = {
  slug: "partners",
  labels: { singular: "Sponsor or partner", plural: "Sponsors and partners" },
  admin: {
    hidden: hideWithoutCmsRole("partners"),
    group: "Sponsorship",
    defaultColumns: ["name", "showOnHome", "_status"],
    useAsTitle: "name",
  },
  access: {
    create: cmsEditor("partners"),
    delete: cmsEditor("partners"),
    read: publishedOrCmsEditor("partners"),
    readVersions: cmsEditor("partners"),
    update: cmsEditor("partners"),
  },
  fields: [
    { name: "name", type: "text", required: true },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      validate: validateSlug,
    },
    { name: "website", type: "text", validate: validateRecordWebsite },
    { name: "logo", type: "relationship", relationTo: "media" },
    {
      name: "showOnHome",
      type: "checkbox",
      defaultValue: false,
      admin: { description: "Include this published partner in Home → Supported By. Add a website and a published image." },
    },
  ],
  versions: { drafts: true },
};
