import { sql } from "@payloadcms/db-postgres";
import { getPayload } from "payload";

import { assertLocalSeedTarget, assertTestingSeedTarget, seedHomePage } from "./seed-home.ts";

const args = process.argv.slice(2);
if (args.some(arg => arg !== "--testing")) throw new Error("Usage: payload:seed:home [--testing]");
const assertTarget = args.includes("--testing") ? assertTestingSeedTarget : assertLocalSeedTarget;
assertTarget(process.env.PAYLOAD_DATABASE_URI, process.env.VERCEL);

if (process.env.NODE_ENV !== "production") {
  throw new Error("Run with NODE_ENV=production so seeding uses reviewed migrations.");
}
const { default: config } = await import("../../../payload.config.ts");
const payload = await getPayload({ config });
async function readArchivedImpact() {
  const { rows: [archive] } = await payload.db.drizzle.execute<{ exists: boolean }>(sql`
    SELECT to_regclass('payload.retired_sections') IS NOT NULL AS exists
  `);
  if (!archive?.exists) return;

  const { rows: [impact] } = await payload.db.drizzle.execute<{
    heading: string;
    description: string | null;
    statistics: { number: string; description: string }[] | null;
  }>(sql`
    SELECT section.heading, section.description, (
      SELECT json_agg(json_build_object('number', stat.number, 'description', stat.description) ORDER BY stat._order)
      FROM payload.retired_sections_statistics AS stat
      WHERE stat._parent_id = section.id
    ) AS statistics
    FROM payload.retired_sections AS section
    WHERE section.key = 'home-impact' AND section._status = 'published'
  `);
  if (!impact) return;
  return {
    heading: impact.heading,
    description: impact.description ?? undefined,
    ...(impact.statistics?.length ? { statistics: impact.statistics } : {}),
  };
}

try {
  payload.logger.info(`Homepage seed: ${await seedHomePage(payload, readArchivedImpact)}`);
} finally {
  await payload.destroy();
}
// Payload's Postgres listener can outlive destroy() in a one-shot process.
process.exit(0);
