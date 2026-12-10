import "server-only";

import { withHomeRelationships } from "./home-page";
import { createContentReader } from "./reader";

/**
 * Lazy initialization keeps static/disabled consumers independent of Payload.
 * Public reads deliberately have no editor context and never override access.
 * Payload may reuse its connection pool; every read queries Postgres anew.
 */
export const payloadContentReader = createContentReader(async (key) => {
  const [{ getPayload }, { default: config }] = await Promise.all([
    import("payload"),
    import("@payload-config"),
  ]);
  const payload = await getPayload({ config });
  const result = await payload.find({
    collection: "content-sections",
    where: { and: [{ key: { equals: key } }, { status: { equals: "published" } }] },
    overrideAccess: false,
    depth: 0,
    limit: 1,
    pagination: false,
  });
  return result.docs[0] ?? null;
});

/** Page drafts never inherit the visitor's editor session or replace published content. */
export const payloadPageReader = createContentReader(async (slug) => {
  const [{ getPayload }, { default: config }] = await Promise.all([
    import("payload"), import("@payload-config"),
  ]);
  const payload = await getPayload({ config });
  const result = await payload.find({
    collection: "pages",
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
    draft: false,
    overrideAccess: false,
    depth: 1,
    limit: 1,
    pagination: false,
  });
  const page = result.docs[0];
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

export const payloadCareersPageReader = createContentReader(async (slug) => {
  const [{ getPayload }, { default: config }] = await Promise.all([
    import("payload"), import("@payload-config"),
  ]);
  const payload = await getPayload({ config });
  const pageResult = await payload.find({
    collection: "pages",
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
    draft: false,
    overrideAccess: false,
    depth: 0,
    limit: 1,
    pagination: false,
  });
  const page = pageResult.docs[0];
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
