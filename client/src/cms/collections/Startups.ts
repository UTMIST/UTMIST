import type { CollectionConfig } from "payload";

import { cmsEditor, hideWithoutCmsRole, publishedOrCmsEditor } from "../access.ts";
import { validateHttpUrl, validateSlug } from "../fields.ts";

export const Startups: CollectionConfig = {
  slug: "startups",
  labels: { singular: "Startup listing", plural: "Startup listings" },
  admin: {
    hidden: hideWithoutCmsRole("startups"),
    group: "Content",
    defaultColumns: ["name", "slug", "updatedAt"],
    useAsTitle: "name",
  },
  access: {
    create: cmsEditor("startups"),
    delete: cmsEditor("startups"),
    read: publishedOrCmsEditor("startups"),
    readVersions: cmsEditor("startups"),
    update: cmsEditor("startups"),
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
    { name: "description", type: "textarea", required: true },
    { name: "logo", type: "relationship", relationTo: "media" },
    { name: "website", type: "text", validate: validateHttpUrl },
  ],
  versions: { drafts: true },
};
