import "server-only";

import { findPublishedPage } from "./published-page";
import { createContentReader } from "./reader";

export const payloadAcademicsReader = createContentReader(async (slug) => {
  const { page } = await findPublishedPage(slug, 0);
  return page?.academics ?? null;
});
