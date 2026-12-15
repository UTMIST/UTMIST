import type { Field, TextField, TextareaField, TextFieldSingleValidation } from "payload";
import type { z } from "zod";
import {
  academicsTextSchema, academicsOptionalTextSchema, academicsOptionalLinkSchema,
  academicsImageSchema, academicsOptionalImageSchema,
} from "../shared/lib/content/academics.ts";

const validateWith = (schema: z.ZodTypeAny) => (value: unknown) => {
  const result = schema.safeParse(value);
  return result.success || result.error.issues[0].message;
};
const text = (name: string, multiline = false): TextField | TextareaField => {
  const options = { name, required: true, validate: validateWith(academicsTextSchema) };
  return multiline ? { ...options, type: "textarea" } : { ...options, type: "text" };
};
const validateFaqLabel: TextFieldSingleValidation = (value, { siblingData }) => {
  if (siblingData && "href" in siblingData && typeof siblingData.href === "string" && siblingData.href.trim()) {
    return validateWith(academicsTextSchema)(value);
  }
  return validateWith(academicsOptionalTextSchema)(value);
};
const notice = (name: string): Field => ({ name, type: "textarea", validate: validateWith(academicsOptionalTextSchema) });
const link = (name: string): Field => ({
  name, type: "text", validate: validateWith(academicsOptionalLinkSchema),
  admin: { description: "Site path or HTTPS URL. Leave empty when unavailable." },
});
const sessionFields = (): Field[] => [
  text("title"),
  { name: "track", dbName: ({ tableName }) => tableName?.includes("kickoff") ? "f2f_kickoff_track" : "f2f_session_track", type: "select", required: true, options: ["Foundations", "Frontiers"] },
  text("description", true),
  { name: "startAt", label: "Start date and time", type: "date", admin: { date: { pickerAppearance: "dayAndTime" }, description: "Displayed in Toronto time." } },
  { name: "endAt", label: "End date and time", type: "date", admin: { date: { pickerAppearance: "dayAndTime" }, description: "Displayed in Toronto time." }, validate: (value, { siblingData }) => {
    if (!value) return true;
    const start = siblingData && "startAt" in siblingData ? siblingData.startAt : undefined;
    return (typeof start === "string" && new Date(value).getTime() > new Date(start).getTime()) || "End must be after the start.";
  } },
  // Keep saved schedule text in existing pages and versions.
  { name: "dateTime", type: "text", admin: { hidden: true } },
  { name: "date", type: "text", admin: { hidden: true } },
  { name: "time", type: "text", admin: { hidden: true } },
  text("location"),
  { name: "resources", type: "group", fields: [link("slides"), link("recording"), link("code")] },
];

export const academicsFields: Field[] = [
    { type: "tabs", tabs: [
      { label: "Page Text", fields: [
        { name: "hero", type: "group", fields: [text("eyebrow"), text("title"), text("titleContinuation"), text("exploreLabel"), text("archiveLabel")] },
        { name: "introduction", type: "group", fields: [
          text("heading"), text("description", true), text("foundationsDescription", true), text("frontiersDescription", true),
          { name: "image", type: "text", required: true, validate: validateWith(academicsImageSchema), admin: { description: "Local image path or public Supabase Storage URL; this CMS does not upload files." } },
          text("imageAlt"),
        ] },
      ] },
      { label: "Workshops", fields: [
        { name: "workshops", type: "group", fields: [text("heading"), text("description", true), notice("notice")] },
        { name: "kickoff", label: "Kick-off session", type: "group", fields: sessionFields() },
        { name: "topics", type: "array", required: true, minRows: 1, admin: { description: "Drag topics and sessions into their display order." }, fields: [
          text("label"), text("title"),
          { name: "sessions", type: "array", required: true, minRows: 1, fields: sessionFields() },
        ] },
      ] },
      { label: "FAQs", fields: [
        text("faqHeading"),
        { name: "faqs", type: "array", required: true, minRows: 1, fields: [
          text("question"), text("answer", true), link("href"),
          { name: "linkLabel", type: "text", validate: validateFaqLabel },
        ] },
      ] },
      { label: "Team", fields: [
        text("teamHeading"), notice("teamNotice"),
        { name: "team", type: "array", required: true, minRows: 1, fields: [
          text("name"), text("role"),
          { name: "image", type: "text", validate: validateWith(academicsOptionalImageSchema), admin: { description: "Local image path or public Supabase Storage URL. Empty uses the placeholder portrait." } },
          { name: "isDirector", label: "Show director badge", type: "checkbox", defaultValue: false },
        ] },
      ] },
    ] },
];
