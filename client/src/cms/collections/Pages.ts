import type { CollectionConfig, Condition } from "payload";

import { homePagePublishSchema } from "../../shared/lib/content/home-page.ts";
import { cmsEditor, hideWithoutCmsRole, publishedOrCmsEditor } from "../access.ts";
import { validateSlug } from "../fields.ts";
import { academicsFields } from "../academics-fields.ts";
import { homeSections } from "../home-sections.ts";

const pageTemplates = [
  "home",
  "departments",
  "sponsors",
  "projects",
  "blog",
  "startups",
  "careers",
  "events",
  "ai2",
  "eigenai",
  "ml-fundamentals",
].map((value) => ({ label: value, value }));

const routedPageTemplates = ["home", "ml-fundamentals"] as const;

const otherTemplates: Condition = (_, siblingData) => siblingData.template !== "home";
const genericCopy: Condition = (_, { template }) => template !== "home" && template !== "ml-fundamentals";

export const Pages: CollectionConfig = {
  slug: "pages",
  admin: {
    hidden: hideWithoutCmsRole("website-pages"),
    group: "Website",
    defaultColumns: ["title", "slug", "template", "updatedAt"],
    useAsTitle: "title",
  },
  access: {
    create: cmsEditor("website-pages"),
    delete: cmsEditor("website-pages"),
    read: publishedOrCmsEditor("website-pages"),
    readVersions: cmsEditor("website-pages"),
    update: cmsEditor("website-pages"),
  },
  hooks: {
    beforeValidate: [
      async ({ data, originalDoc }) => {
        const slug = data?.slug === undefined ? originalDoc?.slug : data.slug;
        const template = data?.template === undefined ? originalDoc?.template : data.template;
        const route = routedPageTemplates.find(value =>
          [slug, template, originalDoc?.slug, originalDoc?.template].includes(value),
        );

        if (route && (slug !== route || template !== route)) {
          const { ValidationError } = await import("payload");
          throw new ValidationError({
            collection: "pages",
            errors: [{
              path: slug === route ? "template" : "slug",
              message: `The ${route === "home" ? "homepage" : "Academics page"} must keep "${route}" as its slug and template.`,
            }],
          });
        }
        return data;
      },
    ],
  },
  fields: [
    { name: "title", type: "text", required: true },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { description: "Use home for the root route." },
      validate: validateSlug,
    },
    {
      name: "template",
      type: "select",
      required: true,
      unique: true,
      options: pageTemplates,
    },
    {
      name: "sections",
      type: "blocks",
      blocks: homeSections,
      admin: { condition: (_, siblingData) => siblingData.template === "home", initCollapsed: true },
      validate: (value, { data }) => {
        const isHome = data && (
          ("template" in data && data.template === "home") || ("slug" in data && data.slug === "home")
        );
        if (!isHome) return true;
        const result = homePagePublishSchema.safeParse({ sections: value });
        return result.success || result.error.issues.map(issue => issue.message).join(". ");
      },
    },
    {
      name: "academics",
      type: "group",
      fields: academicsFields,
      admin: { condition: (_, data) => data.template === "ml-fundamentals" },
    },
    {
      name: "introduction",
      admin: { condition: genericCopy },
      type: "group",
      fields: [
        { name: "heading", type: "text", required: true },
        { name: "description", type: "textarea", required: true },
      ],
    },
    {
      name: "faq",
      admin: { condition: genericCopy },
      type: "array",
      fields: [
        { name: "question", type: "text", required: true },
        { name: "answer", type: "textarea", required: true },
      ],
    },
    {
      name: "featuredEvents",
      admin: { condition: genericCopy },
      type: "relationship",
      relationTo: "events",
      hasMany: true,
    },
    {
      name: "featuredProjects",
      admin: { condition: genericCopy },
      type: "relationship",
      relationTo: "projects",
      hasMany: true,
    },
    {
      name: "featuredPosts",
      admin: { condition: genericCopy },
      type: "relationship",
      relationTo: "posts",
      hasMany: true,
    },
    {
      name: "careerListings",
      admin: { condition: genericCopy },
      type: "relationship",
      relationTo: "careers",
      hasMany: true,
    },
    {
      name: "startupListings",
      admin: { condition: genericCopy },
      type: "relationship",
      relationTo: "startups",
      hasMany: true,
    },
    {
      name: "partners",
      admin: { condition: genericCopy },
      type: "array",
      fields: [
        {
          name: "partner",
          type: "relationship",
          relationTo: "partners",
          required: true,
        },
        {
          name: "context",
          type: "text",
          admin: { description: "For example, sponsorship package or tier." },
        },
      ],
    },
    {
      name: "sponsorshipPackages",
      type: "array",
      admin: { condition: (_, siblingData) => siblingData.template === "sponsors" },
      fields: [
        { name: "name", type: "text", required: true },
        { name: "price", type: "number", required: true, min: 0 },
        {
          name: "benefits",
          type: "array",
          fields: [{ name: "benefit", type: "text", required: true }],
        },
      ],
    },
    {
      name: "people",
      admin: { condition: genericCopy },
      type: "array",
      fields: [
        {
          name: "person",
          type: "relationship",
          relationTo: "people",
          required: true,
        },
        { name: "role", type: "text", required: true },
      ],
    },
    {
      name: "metadata",
      label: "Metadata (SEO)",
      admin: { condition: otherTemplates },
      type: "group",
      fields: [
        { name: "title", type: "text" },
        { name: "description", type: "textarea" },
        { name: "image", type: "relationship", relationTo: "media" },
      ],
    },
  ],
  versions: { drafts: true },
};
