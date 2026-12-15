import { sql, type MigrateDownArgs, type MigrateUpArgs } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE payload.pages ADD COLUMN IF NOT EXISTS academics_kickoff_start_at timestamptz, ADD COLUMN IF NOT EXISTS academics_kickoff_end_at timestamptz;
    ALTER TABLE payload._pages_v ADD COLUMN IF NOT EXISTS version_academics_kickoff_start_at timestamptz, ADD COLUMN IF NOT EXISTS version_academics_kickoff_end_at timestamptz;
    ALTER TABLE payload.pages_academics_topics_sessions ADD COLUMN IF NOT EXISTS start_at timestamptz, ADD COLUMN IF NOT EXISTS end_at timestamptz;
    ALTER TABLE payload._pages_v_version_academics_topics_sessions ADD COLUMN IF NOT EXISTS start_at timestamptz, ADD COLUMN IF NOT EXISTS end_at timestamptz;
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE payload.pages DROP COLUMN academics_kickoff_start_at, DROP COLUMN academics_kickoff_end_at;
    ALTER TABLE payload._pages_v DROP COLUMN version_academics_kickoff_start_at, DROP COLUMN version_academics_kickoff_end_at;
    ALTER TABLE payload.pages_academics_topics_sessions DROP COLUMN start_at, DROP COLUMN end_at;
    ALTER TABLE payload._pages_v_version_academics_topics_sessions DROP COLUMN start_at, DROP COLUMN end_at;
  `);
}
