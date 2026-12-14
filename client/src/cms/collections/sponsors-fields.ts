import type { GroupField } from "payload";

import { validateRecordDestination } from "../fields.ts";

export const sponsorsRedesign: GroupField = {
  name: "sponsors",
  label: "Sponsors redesign",
  type: "group",
  admin: {
    condition: (_, siblingData) => siblingData.template === "sponsors",
    description: "Use Introduction for the partnership intro and Partners for the sponsor logo roster. Publishing requires complete content for both layouts; incomplete drafts can be saved. Network copy is required when partners are selected. The additional partnership panel is hidden when there are no related links.",
  },
  fields: [
    {
      type: "collapsible",
      label: "Hero and Sponsor Us button",
      fields: [
        { name: "heroHeading", type: "text" },
        { name: "heroDescription", type: "textarea" },
        {
          name: "sponsorButtonLabel",
          label: "Sponsor Us button label",
          type: "text",
          admin: { description: "This button appears below the partnership introduction and jumps to the contact section." },
        },
      ],
    },
    {
      type: "collapsible",
      label: "Sponsor network",
      admin: { initCollapsed: true },
      fields: [
        { name: "networkHeading", type: "text" },
        { name: "networkDescription", type: "textarea" },
      ],
    },
    {
      type: "collapsible",
      label: "Customize your sponsorship",
      admin: { initCollapsed: true },
      fields: [
        { name: "optionsHeading", label: "Section heading", type: "text" },
        {
          name: "optionGroups",
          label: "Benefit groups",
          type: "array",
          admin: { description: "Group related benefits in the order they should appear on the page." },
          fields: [
            { name: "name", label: "Group name", type: "text", required: true },
            {
              name: "benefits",
              type: "array",
              fields: [{ name: "benefit", type: "text", required: true }],
            },
          ],
        },
      ],
    },
    {
      type: "collapsible",
      label: "Additional partnership options and related links",
      admin: { initCollapsed: true },
      fields: [
        { name: "flexibleHeading", label: "Additional partnership options heading", type: "text" },
        { name: "flexibleDescription", label: "Additional partnership options description", type: "textarea" },
        { name: "learnMoreHeading", type: "text" },
        {
          name: "relatedLinks",
          type: "array",
          fields: [
            { name: "label", type: "text", required: true },
            { name: "href", label: "Destination", type: "text", required: true, validate: validateRecordDestination },
          ],
        },
      ],
    },
    {
      type: "collapsible",
      label: "Contact",
      admin: { initCollapsed: true },
      fields: [
        { name: "contactHeading", type: "text", admin: { description: "Also used by the legacy contact form." } },
        { name: "contactDescription", type: "textarea", admin: { description: "Also used by the legacy contact form." } },
        { name: "contactEmail", type: "email", admin: { description: "Also used by the legacy contact form as its email destination." } },
        { name: "contactButtonLabel", label: "Email button label", type: "text" },
      ],
    },
  ],
};
