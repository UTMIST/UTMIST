import "server-only";

import { z } from "zod";

import careers from "@/assets/careers.json";
import { createClient, payloadCareersPageReader, readCmsContent } from "@/shared/lib/server";

const text = z.string().trim().min(1);
const applicationUrl = z.string().trim().url()
  .refine((value) => /^https?:\/\//i.test(value), "Use an HTTP or HTTPS application URL");
const optionalDate = z.string()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Use a valid date")
  .nullish()
  .transform((value) => value ?? undefined);

const careerSchema = z.object({
  id: z.union([z.number().int().positive(), z.string().trim().min(1)]),
  title: text,
  department: text,
  division: z.string().trim().nullish().transform((value) => value || undefined),
  description: z.string().trim().nullish().transform((value) => value || undefined),
  applicationUrl,
  opensAt: optionalDate,
  closesAt: optionalDate,
});

export const careersPageSchema = z.object({
  slug: z.literal("careers"),
  template: z.literal("careers"),
  introduction: z.object({ heading: text, description: text }),
  faq: z.array(z.object({ question: text, answer: text })).nullish(),
  careerListings: z.array(careerSchema).nullish().transform((value) => value ?? []),
}).transform(({ introduction, careerListings, faq }) => ({ introduction, careerListings, faq }));

export type CareerListing = z.infer<typeof careerSchema>;
export type CareersPageContent = z.infer<typeof careersPageSchema>;

export const careersPageDefinition = {
  key: "careers",
  schema: careersPageSchema,
};

export const careersPageFallback = careersPageSchema.parse({
  slug: "careers",
  template: "careers",
  introduction: {
    heading: "Join the Team",
    description: "Learn, build, and explore the world of machine intelligence with us.",
  },
  careerListings: careers.map((career) => ({
    id: career.applicationLink,
    title: career.title,
    department: career.department,
    division: career.division,
    applicationUrl: career.applicationLink,
  })),
});

export function readCareersPage() {
  return readCmsContent({
    definition: careersPageDefinition,
    fallback: careersPageFallback,
    reader: payloadCareersPageReader,
  });
}

export function partitionCareerListings(
  listings: CareerListing[],
  asOf = new Date(),
) {
  const today = asOf.toISOString().slice(0, 10);
  const open: CareerListing[] = [];
  const closed: CareerListing[] = [];

  for (const listing of listings) {
    const opensOnOrBeforeToday =
      !listing.opensAt || listing.opensAt.slice(0, 10) <= today;
    const closesOnOrAfterToday =
      !listing.closesAt || listing.closesAt.slice(0, 10) >= today;
    (opensOnOrBeforeToday && closesOnOrAfterToday ? open : closed).push(listing);
  }

  return { open, closed };
}

// Keep the CMS introduction and FAQ. Only the database decides which
// recruitment postings are open, including time-of-day cutoffs.
export async function readCareerListings(listings: CareerListing[], recruitment: boolean) {
  if (!recruitment) {
    return partitionCareerListings(listings);
  }

  try {
    const db = await createClient();
    const { data, error } = await db.from("open_recruitment_postings_with_resume_requirement")
      .select("title,summary,department,applicationPath,closesAt")
      .order("closesAt").order("id")
      .returns<{ title: string; summary: string; applicationPath: string; closesAt: string; department: { name: string } }[]>();
    if (error) return null;
    const open: CareerListing[] = (data ?? []).map((row) => ({
      id: row.applicationPath,
      title: row.title,
      department: row.department.name,
      description: row.summary,
      applicationUrl: "/apply/" + row.applicationPath,
      closesAt: row.closesAt,
    }));
    return { open, closed: [] };
  } catch {
    return null;
  }
}
