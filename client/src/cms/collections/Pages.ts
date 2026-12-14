import type { CollectionConfig, Condition } from "payload";

import { homePagePublishSchema } from "../../shared/lib/content/home-page.ts";
import { SPONSORS_DISPLAY_LIMIT } from "../../shared/lib/content/sponsors-limits.ts";
import { sponsorsPagePublishSchema } from "../../shared/lib/content/sponsors-page.ts";
import { cmsEditor, hideWithoutCmsRole, publishedOrCmsEditor } from "../access.ts";
import { validateSlug } from "../fields.ts";
import { homeSections } from "../home-sections.ts";
import { sponsorsRedesign } from "./sponsors-fields.ts";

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

const otherTemplates: Condition = (_, siblingData) => siblingData.template !== "home";
const otherNonSponsorTemplates: Condition = (_, siblingData) =>
  siblingData.template !== "home" && siblingData.template !== "sponsors";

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
        const isHome = slug === "home" || template === "home"
          || originalDoc?.slug === "home" || originalDoc?.template === "home";

        if (isHome && (slug !== "home" || template !== "home")) {
          const { ValidationError } = await import("payload");
          throw new ValidationError({
            collection: "pages",
            errors: [{
              path: slug === "home" ? "template" : "slug",
              message: 'The homepage must keep "home" as its slug and template.',
            }],
          });
        }
        const isSponsors = slug === "sponsors" || template === "sponsors"
          || originalDoc?.slug === "sponsors" || originalDoc?.template === "sponsors";
        if (isSponsors && (slug !== "sponsors" || template !== "sponsors")) {
          const { ValidationError } = await import("payload");
          throw new ValidationError({ collection: "pages", errors: [{
            path: slug === "sponsors" ? "template" : "slug",
            message: 'The Sponsors page must keep "sponsors" as its slug and template.',
          }] });
        }
        const status = data?._status ?? originalDoc?._status;
        if (isSponsors && status === "published") {
          const result = sponsorsPagePublishSchema.safeParse({
            ...originalDoc, ...data,
            introduction: data?.introduction === null ? null : { ...originalDoc?.introduction, ...data?.introduction },
            sponsors: data?.sponsors === null ? null : { ...originalDoc?.sponsors, ...data?.sponsors },
          });
          if (!result.success) {
            const { ValidationError } = await import("payload");
            throw new ValidationError({ collection: "pages", errors: result.error.issues.map(issue => ({
              path: issue.path.join("."), message: issue.message,
            })) });
          }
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
      name: "introduction",
      admin: { condition: otherTemplates },
      type: "group",
      fields: [
        { name: "heading", type: "text", required: true },
        { name: "description", type: "textarea", required: true },
      ],
    },
    sponsorsRedesign,
    {
      name: "faq",
      admin: { condition: otherNonSponsorTemplates },
      type: "array",
      fields: [
        { name: "question", type: "text", required: true },
        { name: "answer", type: "textarea", required: true },
      ],
    },
    {
      name: "featuredEvents",
      admin: { condition: otherNonSponsorTemplates },
      type: "relationship",
      relationTo: "events",
      hasMany: true,
    },
    {
      name: "featuredProjects",
      admin: { condition: otherNonSponsorTemplates },
      type: "relationship",
      relationTo: "projects",
      hasMany: true,
    },
    {
      name: "featuredPosts",
      admin: { condition: otherNonSponsorTemplates },
      type: "relationship",
      relationTo: "posts",
      hasMany: true,
    },
    {
      name: "careerListings",
      admin: { condition: otherNonSponsorTemplates },
      type: "relationship",
      relationTo: "careers",
      hasMany: true,
    },
    {
      name: "startupListings",
      admin: { condition: otherNonSponsorTemplates },
      type: "relationship",
      relationTo: "startups",
      hasMany: true,
    },
    {
      name: "partners",
      admin: { condition: otherTemplates, description: `Sponsors pages can select up to ${SPONSORS_DISPLAY_LIMIT} partners, displayed in order.` },
      type: "array",
      validate: (value, { data }) => !data || !("template" in data) || data.template !== "sponsors" || !value || value.length <= SPONSORS_DISPLAY_LIMIT
        || `Sponsors pages can select at most ${SPONSORS_DISPLAY_LIMIT} partners.`,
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
          admin: {
            condition: (data) => data.template !== "sponsors",
            description: "For example, sponsorship package or tier.",
          },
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
      admin: { condition: otherNonSponsorTemplates },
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
