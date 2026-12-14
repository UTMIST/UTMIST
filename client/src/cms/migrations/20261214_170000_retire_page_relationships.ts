import { sql, type MigrateDownArgs, type MigrateUpArgs } from "@payloadcms/db-postgres";

const relationshipTables = ["pages_rels", "_pages_v_rels"];
const retiredTables = [...relationshipTables, "pages_partners", "_pages_v_version_partners"];

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE payload.retired_section_page_relationships (
      source_table text NOT NULL,
      row_data jsonb NOT NULL
    );
    LOCK TABLE payload.pages_rels, payload._pages_v_rels,
      payload.pages_partners, payload._pages_v_version_partners IN ACCESS EXCLUSIVE MODE;
  `);

  for (const name of relationshipTables) {
    const table = sql.identifier(name);
    const { rows } = await db.execute(sql`
      SELECT DISTINCT path FROM payload.${table}
      WHERE regexp_replace(path, '^version[.]', '') NOT IN (
        'featuredEvents', 'featuredProjects', 'featuredPosts', 'careerListings', 'startupListings'
      );
    `);
    if (rows.length) {
      throw new Error(`Expected only retired Pages relationship paths in ${name}: ${rows.map(({ path }) => path).join(", ")}`);
    }
  }

  // Save relationships from both live pages and versions before removing their tables.
  for (const name of retiredTables) {
    const table = sql.identifier(name);
    await db.execute(sql`
      INSERT INTO payload.retired_section_page_relationships
        SELECT ${name}, to_jsonb(relationship) FROM payload.${table} AS relationship;
    `);
    await db.execute(sql`DROP TABLE payload.${table};`);
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE "payload"."pages_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "events_id" integer,
      "projects_id" integer,
      "posts_id" integer,
      "careers_id" integer,
      "startups_id" integer
    );
    CREATE INDEX "pages_rels_order_idx" ON "payload"."pages_rels" USING btree ("order");
    CREATE INDEX "pages_rels_parent_idx" ON "payload"."pages_rels" USING btree ("parent_id");
    CREATE INDEX "pages_rels_path_idx" ON "payload"."pages_rels" USING btree ("path");
    CREATE INDEX "pages_rels_events_id_idx" ON "payload"."pages_rels" USING btree ("events_id");
    CREATE INDEX "pages_rels_projects_id_idx" ON "payload"."pages_rels" USING btree ("projects_id");
    CREATE INDEX "pages_rels_posts_id_idx" ON "payload"."pages_rels" USING btree ("posts_id");
    CREATE INDEX "pages_rels_careers_id_idx" ON "payload"."pages_rels" USING btree ("careers_id");
    CREATE INDEX "pages_rels_startups_id_idx" ON "payload"."pages_rels" USING btree ("startups_id");
    ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "payload"."events"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_projects_fk" FOREIGN KEY ("projects_id") REFERENCES "payload"."projects"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_posts_fk" FOREIGN KEY ("posts_id") REFERENCES "payload"."posts"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_careers_fk" FOREIGN KEY ("careers_id") REFERENCES "payload"."careers"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_startups_fk" FOREIGN KEY ("startups_id") REFERENCES "payload"."startups"("id") ON DELETE cascade ON UPDATE no action;
    CREATE TABLE "payload"."_pages_v_rels" (
      "id" serial PRIMARY KEY NOT NULL,
      "order" integer,
      "parent_id" integer NOT NULL,
      "path" varchar NOT NULL,
      "events_id" integer,
      "projects_id" integer,
      "posts_id" integer,
      "careers_id" integer,
      "startups_id" integer
    );
    CREATE INDEX "_pages_v_rels_order_idx" ON "payload"."_pages_v_rels" USING btree ("order");
    CREATE INDEX "_pages_v_rels_parent_idx" ON "payload"."_pages_v_rels" USING btree ("parent_id");
    CREATE INDEX "_pages_v_rels_path_idx" ON "payload"."_pages_v_rels" USING btree ("path");
    CREATE INDEX "_pages_v_rels_events_id_idx" ON "payload"."_pages_v_rels" USING btree ("events_id");
    CREATE INDEX "_pages_v_rels_projects_id_idx" ON "payload"."_pages_v_rels" USING btree ("projects_id");
    CREATE INDEX "_pages_v_rels_posts_id_idx" ON "payload"."_pages_v_rels" USING btree ("posts_id");
    CREATE INDEX "_pages_v_rels_careers_id_idx" ON "payload"."_pages_v_rels" USING btree ("careers_id");
    CREATE INDEX "_pages_v_rels_startups_id_idx" ON "payload"."_pages_v_rels" USING btree ("startups_id");
    ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_events_fk" FOREIGN KEY ("events_id") REFERENCES "payload"."events"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_projects_fk" FOREIGN KEY ("projects_id") REFERENCES "payload"."projects"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_posts_fk" FOREIGN KEY ("posts_id") REFERENCES "payload"."posts"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_careers_fk" FOREIGN KEY ("careers_id") REFERENCES "payload"."careers"("id") ON DELETE cascade ON UPDATE no action;
    ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_startups_fk" FOREIGN KEY ("startups_id") REFERENCES "payload"."startups"("id") ON DELETE cascade ON UPDATE no action;
    CREATE TABLE "payload"."pages_partners" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" varchar PRIMARY KEY NOT NULL,
      "partner_id" integer,
      "context" varchar
    );
    CREATE INDEX "pages_partners_order_idx" ON "payload"."pages_partners" USING btree ("_order");
    CREATE INDEX "pages_partners_parent_id_idx" ON "payload"."pages_partners" USING btree ("_parent_id");
    CREATE INDEX "pages_partners_partner_idx" ON "payload"."pages_partners" USING btree ("partner_id");
    ALTER TABLE "payload"."pages_partners" ADD CONSTRAINT "pages_partners_partner_id_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "payload"."partners"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "payload"."pages_partners" ADD CONSTRAINT "pages_partners_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
    CREATE TABLE "payload"."_pages_v_version_partners" (
      "_order" integer NOT NULL,
      "_parent_id" integer NOT NULL,
      "id" serial PRIMARY KEY NOT NULL,
      "partner_id" integer,
      "context" varchar,
      "_uuid" varchar
    );
    CREATE INDEX "_pages_v_version_partners_order_idx" ON "payload"."_pages_v_version_partners" USING btree ("_order");
    CREATE INDEX "_pages_v_version_partners_parent_id_idx" ON "payload"."_pages_v_version_partners" USING btree ("_parent_id");
    CREATE INDEX "_pages_v_version_partners_partner_idx" ON "payload"."_pages_v_version_partners" USING btree ("partner_id");
    ALTER TABLE "payload"."_pages_v_version_partners" ADD CONSTRAINT "_pages_v_version_partners_partner_id_partners_id_fk" FOREIGN KEY ("partner_id") REFERENCES "payload"."partners"("id") ON DELETE set null ON UPDATE no action;
    ALTER TABLE "payload"."_pages_v_version_partners" ADD CONSTRAINT "_pages_v_version_partners_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  `);
  for (const name of retiredTables) {
    const table = sql.identifier(name);
    await db.execute(sql`
      INSERT INTO payload.${table}
        SELECT (jsonb_populate_record(NULL::payload.${table}, row_data)).*
        FROM payload.retired_section_page_relationships WHERE source_table = ${name};
    `);
  }
  await db.execute(sql`
    SELECT setval('payload.pages_rels_id_seq', COALESCE(max(id), 1), max(id) IS NOT NULL) FROM payload.pages_rels;
    SELECT setval('payload._pages_v_rels_id_seq', COALESCE(max(id), 1), max(id) IS NOT NULL) FROM payload._pages_v_rels;
    SELECT setval('payload._pages_v_version_partners_id_seq', COALESCE(max(id), 1), max(id) IS NOT NULL) FROM payload._pages_v_version_partners;
    DROP TABLE payload.retired_section_page_relationships;
  `);
}
