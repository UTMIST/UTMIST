import type { CollectionConfig } from "payload";

import { cmsEditor, hideWithoutCmsRole, publishedOrCmsEditor } from "../access.ts";
import { validateHttpUrl, validateSlug } from "../fields.ts";

export const People: CollectionConfig = {
  slug: "people",
  admin: {
    hidden: hideWithoutCmsRole("people"),
    group: "Content",
    defaultColumns: ["name", "slug", "updatedAt"],
    useAsTitle: "name",
  },
  access: {
    create: cmsEditor("people"),
    delete: cmsEditor("people"),
    read: publishedOrCmsEditor("people"),
    readVersions: cmsEditor("people"),
    update: cmsEditor("people"),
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
    { name: "bio", type: "textarea" },
    {
      name: "photo",
      type: "relationship",
      relationTo: "media",
    },
    { name: "profileUrl", type: "text", validate: validateHttpUrl },
  ],
  versions: { drafts: true },
};
