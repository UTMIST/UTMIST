import type { MigrateUpArgs } from "@payloadcms/db-postgres";
import { getPayload } from "payload";

import { assertLocalSeedTarget, assertTestingSeedTarget } from "../seeds/seed-home.ts";
import { upgradePrototypePages } from "./prototype-pages.ts";

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== "--testing")) {
  throw new Error("Usage: payload:upgrade:prototype [--testing]");
}
const assertTarget = args[0] === "--testing" ? assertTestingSeedTarget : assertLocalSeedTarget;
assertTarget(process.env.PAYLOAD_DATABASE_URI, process.env.VERCEL);
if (process.env.NODE_ENV !== "production") throw new Error("Run with NODE_ENV=production.");

const { default: config } = await import("../../../payload.config.ts");
const payload = await getPayload({ config });
try {
  await payload.db.migrate({
    migrations: [{
      name: "20261127_prototype_pages_upgrade",
      up: args => upgradePrototypePages(args as MigrateUpArgs),
      down: async () => {
        throw new Error("Restore the pre-upgrade testing database backup to undo this cutover.");
      },
    }],
  });
} finally {
  await payload.destroy();
}
process.exit(0);
