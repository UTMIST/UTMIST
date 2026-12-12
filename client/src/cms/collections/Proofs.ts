import type { CollectionConfig } from "payload";

import { cmsEditor, hideWithoutCmsRole, publishedOrCmsEditor } from "../access.ts";

const editProofs = cmsEditor("proofs");

export const Proofs: CollectionConfig = {
  slug: "proofs",
  labels: {
    singular: "CMS proof",
    plural: "CMS proofs",
  },
  admin: { group: "Operations", hidden: hideWithoutCmsRole("proofs"),
    defaultColumns: ["title", "status", "updatedAt"],
    useAsTitle: "title",
  },
  access: {
    create: editProofs,
    delete: editProofs,
    read: publishedOrCmsEditor("proofs", "status"),
    update: editProofs,
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "message",
      type: "textarea",
      required: true,
    },
    {
      name: "status",
      type: "select",
      defaultValue: "draft",
      options: [
        { label: "Draft", value: "draft" },
        { label: "Published", value: "published" },
      ],
      required: true,
    },
  ],
};
