import { getPayload, type Payload, type SanitizedConfig } from "payload";

import { academicsContent } from "../shared/lib/content/academics-fixture.ts";
import {
  seedPublicContent,
  type SeedPayload,
} from "./seed-public-content.ts";

function hasEditorialContent(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === "object") return Object.values(value).some(hasEditorialContent);
  return typeof value === "string" ? value.length > 0 : value === true;
}

async function seedExistingAcademicsDraft(payload: Payload) {
  const { docs: [page] } = await payload.find({
    collection: "pages",
    where: { and: [{ slug: { equals: "ml-fundamentals" } }, { template: { equals: "ml-fundamentals" } }] },
    draft: true,
    depth: 0,
    limit: 1,
    pagination: false,
    overrideAccess: true,
  });
  if (!page || page._status === "draft" || hasEditorialContent(page.academics)) return;

  await payload.update({
    collection: "pages",
    id: page.id,
    data: { academics: academicsContent },
    draft: true,
    overrideAccess: true,
  });
  payload.logger.info("Academics content seeded as a draft. Review and publish it in Pages.");
}

export async function script(config: SanitizedConfig) {
  const payload = await getPayload({ config });

  try {
    const result = await seedPublicContent(payload as unknown as SeedPayload);
    await seedExistingAcademicsDraft(payload);
    payload.logger.info(
      `Public content seed complete: ${result.created} created, ${result.updated} updated, ${result.skipped} already present.`,
    );
  } catch (error) {
    payload.logger.error({ err: error }, "Public content seed failed.");
    await payload.destroy();
    process.exit(1);
  }

  await payload.destroy();
}
