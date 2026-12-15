import "server-only";

import { withHomeRelationships } from "./home-page";
import { createContentReader } from "./reader";

import { findPublishedPage } from "./published-page";

export const payloadPageReader = createContentReader(async (slug) => {
  const { payload, page } = await findPublishedPage(slug, 1);
  if (!page) return null;

  const partners = await payload.find({
    collection: "partners",
    where: { showOnHome: { equals: true }, _status: { equals: "published" } },
    draft: false,
    overrideAccess: false,
    depth: 1,
    sort: ["name", "id"],
    pagination: false,
  });
  return withHomeRelationships(page, partners.docs);
});

export const payloadSponsorsPageReader = createContentReader(async (slug) => {
  const [{ getPayload }, { default: config }] = await Promise.all([
    import("payload"), import("@payload-config"),
  ]);
  const payload = await getPayload({ config });
  const result = await payload.find({
    collection: "pages",
    where: { and: [
      { slug: { equals: slug } },
      { template: { equals: "sponsors" } },
      { _status: { equals: "published" } },
    ] },
    draft: false,
    overrideAccess: false,
    depth: 2,
    limit: 1,
    pagination: false,
  });
  return result.docs[0] ?? null;
});

export const payloadCareersPageReader = createContentReader(async (slug) => {
  const { payload, page } = await findPublishedPage(slug, 0);
  if (!page) return null;

  const careerIDs = (page.careerListings ?? []).map((career) =>
    typeof career === "number" ? career : career.id,
  );
  if (careerIDs.length === 0) return { ...page, careerListings: [] };

  const careersResult = await payload.find({
    collection: "careers",
    where: {
      and: [
        { id: { in: careerIDs } },
        { _status: { equals: "published" } },
      ],
    },
    draft: false,
    overrideAccess: false,
    depth: 0,
    pagination: false,
  });
  const publishedCareersByID = new Map(
    careersResult.docs.map((career) => [career.id, career]),
  );

  return {
    ...page,
    careerListings: careerIDs.flatMap((id) => {
      const career = publishedCareersByID.get(id);
      return career ? [career] : [];
    }),
  };
});
