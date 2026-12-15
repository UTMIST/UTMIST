import type { CollectionConfig } from "payload";

import { cmsEditor, hideWithoutCmsRole, publishedOrCmsEditor } from "../access.ts";
import { validateRequiredHttpUrl, validateSlug } from "../fields.ts";

export const Posts: CollectionConfig = {
  slug: "posts",
  labels: { singular: "Article link", plural: "Article links" },
  admin: {
    hidden: hideWithoutCmsRole("posts"),
    group: "Content",
    defaultColumns: ["title", "author", "publishedAt", "updatedAt"],
    useAsTitle: "title",
  },
  access: {
    create: cmsEditor("posts"),
    delete: cmsEditor("posts"),
    read: publishedOrCmsEditor("posts"),
    readVersions: cmsEditor("posts"),
    update: cmsEditor("posts"),
  },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      validate: validateSlug,
    },
    { name: "author", type: "text", required: true },
    { name: "publishedAt", type: "date", required: true },
    {
      name: "externalUrl",
      type: "text",
      required: true,
      unique: true,
      validate: validateRequiredHttpUrl,
    },
    { name: "image", type: "relationship", relationTo: "media" },
  ],
  versions: { drafts: true },
};
