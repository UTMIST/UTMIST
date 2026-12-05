import "server-only";

/** Page drafts never inherit the visitor's editor session or replace published content. */
export async function findPublishedPage(slug: string, depth: number) {
  const [{ getPayload }, { default: config }] = await Promise.all([
    import("payload"), import("@payload-config"),
  ]);
  const payload = await getPayload({ config });
  const result = await payload.find({
    collection: "pages",
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
    draft: false,
    overrideAccess: false,
    depth,
    limit: 1,
    pagination: false,
  });
  return { payload, page: result.docs[0] };
}
