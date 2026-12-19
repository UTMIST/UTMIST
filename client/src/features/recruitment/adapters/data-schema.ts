import { z } from "zod";
import { PostingStatus } from "@/features/recruitment/types";

const text = z.string().trim().min(1);
const location = z
  .object({
    country: z.string(),
    address: z.string(),
    city: z.string(),
    postalCode: z.string(),
    provinceOrState: z.string(),
  })
  .strict();
const education = z
  .object({
    school: z.string(),
    educationLevel: z.string(),
    fieldOfStudy: z.string(),
    graduationMonth: z.string(),
    graduationYear: z.string(),
  })
  .strict();

export const candidatePatch = z
  .object({
    name: text,
    firstName: text,
    lastName: z.string().trim(),
    phone: z.string(),
    year: z.string(),
    location,
    education,
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0)
  .refine(({ firstName, lastName, name }) =>
    (firstName === undefined && lastName === undefined) ||
    (firstName !== undefined && lastName !== undefined && name === `${firstName} ${lastName}`.trimEnd()),
  );

export const postingIdSchema = z.string().uuid();
export const postingPathSchema = z.string().max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const postingKeySchema = z.union([postingIdSchema, postingPathSchema]);
export const question = z
  .object({ id: text, prompt: text, required: z.boolean() })
  .strict();
const instant = z.string().datetime({ offset: true });

const applicationUrl = z
  .string()
  .url()
  .refine(
    (value) => {
      const url = URL.parse(value);
      if (
        !url ||
        !/^https:\/\//i.test(value) ||
        /[\s\\]/.test(value) ||
        url.username ||
        url.password
      )
        return false;
      return (
        url.hostname.startsWith("[") ||
        (url.hostname.length <= 253 &&
          url.hostname
            .split(".")
            .every((label) =>
              /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label),
            ))
      );
    },
    { message: "Use an HTTPS application URL with a valid host." },
  )
  .transform((value) => new URL(value).href);

const postingQuestions = z.array(question).max(20).refine(
  (items) => new Set(items.map((q) => q.id)).size === items.length,
  { message: "Question IDs must be unique." },
);
export const newPosting = z.object({
  title: text,
  summary: text,
  description: text,
  departmentId: z.string().uuid(),
  closesAt: instant,
  applicationUrl: applicationUrl.nullable(),
  resumeRequired: z.boolean().optional(),
  questions: postingQuestions.optional(),
}).strict().refine((p) => !p.applicationUrl || (!p.questions?.length && !p.resumeRequired));

export const postingPatch = z
  .object({
    title: text,
    summary: text,
    description: text,
    departmentId: z.string().uuid(),
    status: z.nativeEnum(PostingStatus),
    opensAt: instant,
    closesAt: instant,
    applicationUrl,
    resumeRequired: z.boolean(),
    questions: postingQuestions,
  })
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0)
  .refine(
    (p) =>
      !p.opensAt ||
      !p.closesAt ||
      Date.parse(p.opensAt) < Date.parse(p.closesAt),
    {
      path: ["closesAt"],
      message: "Closing time must follow opening time.",
    },
  );
