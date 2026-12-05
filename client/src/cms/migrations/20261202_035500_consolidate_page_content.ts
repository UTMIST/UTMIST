import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "payload"."pages_academics_topics_sessions" (
    "_order" integer NOT NULL,
    "_parent_id" varchar NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "title" varchar,
    "track" "payload"."f2f_session_track",
    "description" varchar,
    "date" varchar,
    "date_time" varchar,
    "time" varchar,
    "location" varchar,
    "resources_slides" varchar,
    "resources_recording" varchar,
    "resources_code" varchar
  );

  CREATE TABLE "payload"."pages_academics_topics" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar,
    "title" varchar
  );

  CREATE TABLE "payload"."pages_academics_faqs" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "question" varchar,
    "answer" varchar,
    "href" varchar,
    "link_label" varchar
  );

  CREATE TABLE "payload"."pages_academics_team" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "name" varchar,
    "role" varchar,
    "image" varchar,
    "is_director" boolean DEFAULT false
  );

  CREATE TABLE "payload"."_pages_v_version_academics_topics_sessions" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "title" varchar,
    "track" "payload"."f2f_session_track",
    "description" varchar,
    "date" varchar,
    "date_time" varchar,
    "time" varchar,
    "location" varchar,
    "resources_slides" varchar,
    "resources_recording" varchar,
    "resources_code" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "payload"."_pages_v_version_academics_topics" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "label" varchar,
    "title" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "payload"."_pages_v_version_academics_faqs" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "question" varchar,
    "answer" varchar,
    "href" varchar,
    "link_label" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "payload"."_pages_v_version_academics_team" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar,
    "role" varchar,
    "image" varchar,
    "is_director" boolean DEFAULT false,
    "_uuid" varchar
  );

  ALTER TABLE "payload"."content_sections_statistics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."content_sections_academics_topics_sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."content_sections_academics_topics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."content_sections_academics_faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."content_sections_academics_team" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."content_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v_version_statistics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v_version_academics_topics_sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v_version_academics_topics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v_version_academics_faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v_version_academics_team" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages" DROP CONSTRAINT "pages_academics_content_id_content_sections_id_fk";

  ALTER TABLE "payload"."_pages_v" DROP CONSTRAINT "_pages_v_version_academics_content_id_content_sections_id_fk";

  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_content_sections_fk";

  DROP INDEX "payload"."pages_academics_content_idx";
  DROP INDEX "payload"."_pages_v_version_version_academics_content_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_content_sections_id_idx";
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_hero_eyebrow" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_hero_title" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_hero_title_continuation" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_hero_explore_label" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_hero_archive_label" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_introduction_heading" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_introduction_description" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_introduction_foundations_description" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_introduction_frontiers_description" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_introduction_image" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_introduction_image_alt" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_workshops_heading" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_workshops_description" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_workshops_notice" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_kickoff_title" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_kickoff_track" "payload"."f2f_kickoff_track";
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_kickoff_description" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_kickoff_date" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_kickoff_date_time" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_kickoff_time" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_kickoff_location" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_kickoff_resources_slides" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_kickoff_resources_recording" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_kickoff_resources_code" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_faq_heading" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_team_heading" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_team_notice" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_hero_eyebrow" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_hero_title" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_hero_title_continuation" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_hero_explore_label" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_hero_archive_label" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_introduction_heading" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_introduction_description" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_introduction_foundations_description" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_introduction_frontiers_description" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_introduction_image" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_introduction_image_alt" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_workshops_heading" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_workshops_description" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_workshops_notice" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_kickoff_title" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_kickoff_track" "payload"."f2f_kickoff_track";
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_kickoff_description" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_kickoff_date" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_kickoff_date_time" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_kickoff_time" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_kickoff_location" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_kickoff_resources_slides" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_kickoff_resources_recording" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_kickoff_resources_code" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_faq_heading" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_team_heading" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_team_notice" varchar;
  ALTER TABLE "payload"."pages_academics_topics_sessions" ADD CONSTRAINT "pages_academics_topics_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_academics_topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_academics_topics" ADD CONSTRAINT "pages_academics_topics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_academics_faqs" ADD CONSTRAINT "pages_academics_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_academics_team" ADD CONSTRAINT "pages_academics_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_academics_topics_sessions" ADD CONSTRAINT "_pages_v_version_academics_topics_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v_version_academics_topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_academics_topics" ADD CONSTRAINT "_pages_v_version_academics_topics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_academics_faqs" ADD CONSTRAINT "_pages_v_version_academics_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_academics_team" ADD CONSTRAINT "_pages_v_version_academics_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_academics_topics_sessions_order_idx" ON "payload"."pages_academics_topics_sessions" USING btree ("_order");
  CREATE INDEX "pages_academics_topics_sessions_parent_id_idx" ON "payload"."pages_academics_topics_sessions" USING btree ("_parent_id");
  CREATE INDEX "pages_academics_topics_order_idx" ON "payload"."pages_academics_topics" USING btree ("_order");
  CREATE INDEX "pages_academics_topics_parent_id_idx" ON "payload"."pages_academics_topics" USING btree ("_parent_id");
  CREATE INDEX "pages_academics_faqs_order_idx" ON "payload"."pages_academics_faqs" USING btree ("_order");
  CREATE INDEX "pages_academics_faqs_parent_id_idx" ON "payload"."pages_academics_faqs" USING btree ("_parent_id");
  CREATE INDEX "pages_academics_team_order_idx" ON "payload"."pages_academics_team" USING btree ("_order");
  CREATE INDEX "pages_academics_team_parent_id_idx" ON "payload"."pages_academics_team" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_academics_topics_sessions_order_idx" ON "payload"."_pages_v_version_academics_topics_sessions" USING btree ("_order");
  CREATE INDEX "_pages_v_version_academics_topics_sessions_parent_id_idx" ON "payload"."_pages_v_version_academics_topics_sessions" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_academics_topics_order_idx" ON "payload"."_pages_v_version_academics_topics" USING btree ("_order");
  CREATE INDEX "_pages_v_version_academics_topics_parent_id_idx" ON "payload"."_pages_v_version_academics_topics" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_academics_faqs_order_idx" ON "payload"."_pages_v_version_academics_faqs" USING btree ("_order");
  CREATE INDEX "_pages_v_version_academics_faqs_parent_id_idx" ON "payload"."_pages_v_version_academics_faqs" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_academics_team_order_idx" ON "payload"."_pages_v_version_academics_team" USING btree ("_order");
  CREATE INDEX "_pages_v_version_academics_team_parent_id_idx" ON "payload"."_pages_v_version_academics_team" USING btree ("_parent_id");

  UPDATE payload.pages AS page
  SET "academics_hero_eyebrow" = source."academics_hero_eyebrow",
    "academics_hero_title" = source."academics_hero_title",
    "academics_hero_title_continuation" = source."academics_hero_title_continuation",
    "academics_hero_explore_label" = source."academics_hero_explore_label",
    "academics_hero_archive_label" = source."academics_hero_archive_label",
    "academics_introduction_heading" = source."academics_introduction_heading",
    "academics_introduction_description" = source."academics_introduction_description",
    "academics_introduction_foundations_description" = source."academics_introduction_foundations_description",
    "academics_introduction_frontiers_description" = source."academics_introduction_frontiers_description",
    "academics_introduction_image" = source."academics_introduction_image",
    "academics_introduction_image_alt" = source."academics_introduction_image_alt",
    "academics_workshops_heading" = source."academics_workshops_heading",
    "academics_workshops_description" = source."academics_workshops_description",
    "academics_workshops_notice" = source."academics_workshops_notice",
    "academics_kickoff_title" = source."academics_kickoff_title",
    "academics_kickoff_track" = source."academics_kickoff_track",
    "academics_kickoff_description" = source."academics_kickoff_description",
    "academics_kickoff_date" = source."academics_kickoff_date",
    "academics_kickoff_date_time" = source."academics_kickoff_date_time",
    "academics_kickoff_time" = source."academics_kickoff_time",
    "academics_kickoff_location" = source."academics_kickoff_location",
    "academics_kickoff_resources_slides" = source."academics_kickoff_resources_slides",
    "academics_kickoff_resources_recording" = source."academics_kickoff_resources_recording",
    "academics_kickoff_resources_code" = source."academics_kickoff_resources_code",
    "academics_faq_heading" = source."academics_faq_heading",
    "academics_team_heading" = source."academics_team_heading",
    "academics_team_notice" = source."academics_team_notice"
  FROM payload.content_sections AS source
  WHERE page.slug = 'ml-fundamentals' AND source.key = 'f2f'
    AND source.id = page.academics_content_id AND source._status = 'published';

  UPDATE payload._pages_v AS version
  SET "version_academics_hero_eyebrow" = source."academics_hero_eyebrow",
    "version_academics_hero_title" = source."academics_hero_title",
    "version_academics_hero_title_continuation" = source."academics_hero_title_continuation",
    "version_academics_hero_explore_label" = source."academics_hero_explore_label",
    "version_academics_hero_archive_label" = source."academics_hero_archive_label",
    "version_academics_introduction_heading" = source."academics_introduction_heading",
    "version_academics_introduction_description" = source."academics_introduction_description",
    "version_academics_introduction_foundations_description" = source."academics_introduction_foundations_description",
    "version_academics_introduction_frontiers_description" = source."academics_introduction_frontiers_description",
    "version_academics_introduction_image" = source."academics_introduction_image",
    "version_academics_introduction_image_alt" = source."academics_introduction_image_alt",
    "version_academics_workshops_heading" = source."academics_workshops_heading",
    "version_academics_workshops_description" = source."academics_workshops_description",
    "version_academics_workshops_notice" = source."academics_workshops_notice",
    "version_academics_kickoff_title" = source."academics_kickoff_title",
    "version_academics_kickoff_track" = source."academics_kickoff_track",
    "version_academics_kickoff_description" = source."academics_kickoff_description",
    "version_academics_kickoff_date" = source."academics_kickoff_date",
    "version_academics_kickoff_date_time" = source."academics_kickoff_date_time",
    "version_academics_kickoff_time" = source."academics_kickoff_time",
    "version_academics_kickoff_location" = source."academics_kickoff_location",
    "version_academics_kickoff_resources_slides" = source."academics_kickoff_resources_slides",
    "version_academics_kickoff_resources_recording" = source."academics_kickoff_resources_recording",
    "version_academics_kickoff_resources_code" = source."academics_kickoff_resources_code",
    "version_academics_faq_heading" = source."academics_faq_heading",
    "version_academics_team_heading" = source."academics_team_heading",
    "version_academics_team_notice" = source."academics_team_notice"
  FROM payload.content_sections AS source
  WHERE version.version_slug = 'ml-fundamentals' AND source.key = 'f2f'
    AND source.id = version.version_academics_content_id AND source._status = 'published';

  INSERT INTO payload.pages_academics_topics (_order, _parent_id, id, label, title)
  SELECT item._order, page.id, item.id, item.label, item.title
  FROM payload.content_sections_academics_topics AS item
  JOIN payload.pages AS page ON page.academics_content_id = item._parent_id
  WHERE page.slug = 'ml-fundamentals' AND page.academics_hero_title IS NOT NULL;

  INSERT INTO payload._pages_v_version_academics_topics (_order, _parent_id, _uuid, label, title)
  SELECT item._order, version.id, item.id, item.label, item.title
  FROM payload.content_sections_academics_topics AS item
  JOIN payload._pages_v AS version ON version.version_academics_content_id = item._parent_id
  WHERE version.version_slug = 'ml-fundamentals' AND version.version_academics_hero_title IS NOT NULL;

  INSERT INTO payload.pages_academics_faqs (_order, _parent_id, id, question, answer, href, link_label)
  SELECT item._order, page.id, item.id, item.question, item.answer, item.href, item.link_label
  FROM payload.content_sections_academics_faqs AS item
  JOIN payload.pages AS page ON page.academics_content_id = item._parent_id
  WHERE page.slug = 'ml-fundamentals' AND page.academics_hero_title IS NOT NULL;

  INSERT INTO payload._pages_v_version_academics_faqs (_order, _parent_id, _uuid, question, answer, href, link_label)
  SELECT item._order, version.id, item.id, item.question, item.answer, item.href, item.link_label
  FROM payload.content_sections_academics_faqs AS item
  JOIN payload._pages_v AS version ON version.version_academics_content_id = item._parent_id
  WHERE version.version_slug = 'ml-fundamentals' AND version.version_academics_hero_title IS NOT NULL;

  INSERT INTO payload.pages_academics_team (_order, _parent_id, id, name, role, image, is_director)
  SELECT item._order, page.id, item.id, item.name, item.role, item.image, item.is_director
  FROM payload.content_sections_academics_team AS item
  JOIN payload.pages AS page ON page.academics_content_id = item._parent_id
  WHERE page.slug = 'ml-fundamentals' AND page.academics_hero_title IS NOT NULL;

  INSERT INTO payload._pages_v_version_academics_team (_order, _parent_id, _uuid, name, role, image, is_director)
  SELECT item._order, version.id, item.id, item.name, item.role, item.image, item.is_director
  FROM payload.content_sections_academics_team AS item
  JOIN payload._pages_v AS version ON version.version_academics_content_id = item._parent_id
  WHERE version.version_slug = 'ml-fundamentals' AND version.version_academics_hero_title IS NOT NULL;

  INSERT INTO payload.pages_academics_topics_sessions (_order, _parent_id, id, title, track, description, date, date_time, time, location, resources_slides, resources_recording, resources_code)
  SELECT item._order, topic.id, item.id, item.title, item.track, item.description, item.date, item.date_time, item.time, item.location, item.resources_slides, item.resources_recording, item.resources_code
  FROM payload.content_sections_academics_topics_sessions AS item
  JOIN payload.pages_academics_topics AS topic ON topic.id = item._parent_id;

  INSERT INTO payload._pages_v_version_academics_topics_sessions (_order, _parent_id, _uuid, title, track, description, date, date_time, time, location, resources_slides, resources_recording, resources_code)
  SELECT item._order, topic.id, item.id, item.title, item.track, item.description, item.date, item.date_time, item.time, item.location, item.resources_slides, item.resources_recording, item.resources_code
  FROM payload.content_sections_academics_topics_sessions AS item
  JOIN payload._pages_v_version_academics_topics AS topic ON topic._uuid = item._parent_id;

  -- Keep legacy drafts and versions available for recovery without exposing them through Payload.
  ALTER TABLE payload."content_sections_statistics" RENAME TO "retired_sections_statistics";
  ALTER TABLE payload."content_sections_academics_topics_sessions" RENAME TO "retired_sections_academics_topics_sessions";
  ALTER TABLE payload."content_sections_academics_topics" RENAME TO "retired_sections_academics_topics";
  ALTER TABLE payload."content_sections_academics_faqs" RENAME TO "retired_sections_academics_faqs";
  ALTER TABLE payload."content_sections_academics_team" RENAME TO "retired_sections_academics_team";
  ALTER TABLE payload."content_sections" RENAME TO "retired_sections";
  ALTER TABLE payload."_content_sections_v_version_statistics" RENAME TO "retired_section_v_statistics";
  ALTER TABLE payload."_content_sections_v_version_academics_topics_sessions" RENAME TO "retired_section_v_academics_topics_sessions";
  ALTER TABLE payload."_content_sections_v_version_academics_topics" RENAME TO "retired_section_v_academics_topics";
  ALTER TABLE payload."_content_sections_v_version_academics_faqs" RENAME TO "retired_section_v_academics_faqs";
  ALTER TABLE payload."_content_sections_v_version_academics_team" RENAME TO "retired_section_v_academics_team";
  ALTER TABLE payload."_content_sections_v" RENAME TO "retired_section_v";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_content_id";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_content_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "content_sections_id";

  -- Store retired statuses as text so the active schema can drop unused enums.
  ALTER TABLE payload.retired_sections
    ALTER COLUMN status DROP DEFAULT,
    ALTER COLUMN _status DROP DEFAULT,
    ALTER COLUMN status TYPE text,
    ALTER COLUMN _status TYPE text;
  ALTER TABLE payload.retired_section_v
    ALTER COLUMN version_status DROP DEFAULT,
    ALTER COLUMN version__status DROP DEFAULT,
    ALTER COLUMN version_status TYPE text,
    ALTER COLUMN version__status TYPE text;
  DROP TYPE payload.enum_content_sections_status;
  DROP TYPE payload.enum__content_sections_v_version_status;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE payload."retired_sections_statistics" RENAME TO "content_sections_statistics";
  ALTER TABLE payload."retired_sections_academics_topics_sessions" RENAME TO "content_sections_academics_topics_sessions";
  ALTER TABLE payload."retired_sections_academics_topics" RENAME TO "content_sections_academics_topics";
  ALTER TABLE payload."retired_sections_academics_faqs" RENAME TO "content_sections_academics_faqs";
  ALTER TABLE payload."retired_sections_academics_team" RENAME TO "content_sections_academics_team";
  ALTER TABLE payload."retired_sections" RENAME TO "content_sections";
  ALTER TABLE payload."retired_section_v_statistics" RENAME TO "_content_sections_v_version_statistics";
  ALTER TABLE payload."retired_section_v_academics_topics_sessions" RENAME TO "_content_sections_v_version_academics_topics_sessions";
  ALTER TABLE payload."retired_section_v_academics_topics" RENAME TO "_content_sections_v_version_academics_topics";
  ALTER TABLE payload."retired_section_v_academics_faqs" RENAME TO "_content_sections_v_version_academics_faqs";
  ALTER TABLE payload."retired_section_v_academics_team" RENAME TO "_content_sections_v_version_academics_team";
  ALTER TABLE payload."retired_section_v" RENAME TO "_content_sections_v";

  CREATE TYPE payload.enum_content_sections_status AS ENUM ('draft', 'published');
  CREATE TYPE payload.enum__content_sections_v_version_status AS ENUM ('draft', 'published');
  ALTER TABLE payload.content_sections
    ALTER COLUMN status TYPE payload.enum_content_sections_status USING status::payload.enum_content_sections_status,
    ALTER COLUMN _status TYPE payload.enum_content_sections_status USING _status::payload.enum_content_sections_status,
    ALTER COLUMN status SET DEFAULT 'draft',
    ALTER COLUMN _status SET DEFAULT 'draft';
  ALTER TABLE payload._content_sections_v
    ALTER COLUMN version_status TYPE payload.enum__content_sections_v_version_status USING version_status::payload.enum__content_sections_v_version_status,
    ALTER COLUMN version__status TYPE payload.enum__content_sections_v_version_status USING version__status::payload.enum__content_sections_v_version_status,
    ALTER COLUMN version_status SET DEFAULT 'draft',
    ALTER COLUMN version__status SET DEFAULT 'draft';

  ALTER TABLE "payload"."pages_academics_topics_sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_academics_topics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_academics_faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_academics_team" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_version_academics_topics_sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_version_academics_topics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_version_academics_faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_version_academics_team" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."pages_academics_topics_sessions" CASCADE;
  DROP TABLE "payload"."pages_academics_topics" CASCADE;
  DROP TABLE "payload"."pages_academics_faqs" CASCADE;
  DROP TABLE "payload"."pages_academics_team" CASCADE;
  DROP TABLE "payload"."_pages_v_version_academics_topics_sessions" CASCADE;
  DROP TABLE "payload"."_pages_v_version_academics_topics" CASCADE;
  DROP TABLE "payload"."_pages_v_version_academics_faqs" CASCADE;
  DROP TABLE "payload"."_pages_v_version_academics_team" CASCADE;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_content_id" integer;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_content_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "content_sections_id" integer;
  ALTER TABLE "payload"."pages" ADD CONSTRAINT "pages_academics_content_id_content_sections_id_fk" FOREIGN KEY ("academics_content_id") REFERENCES "payload"."content_sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_version_academics_content_id_content_sections_id_fk" FOREIGN KEY ("version_academics_content_id") REFERENCES "payload"."content_sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_content_sections_fk" FOREIGN KEY ("content_sections_id") REFERENCES "payload"."content_sections"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_academics_content_idx" ON "payload"."pages" USING btree ("academics_content_id");
  CREATE INDEX "_pages_v_version_version_academics_content_idx" ON "payload"."_pages_v" USING btree ("version_academics_content_id");
  CREATE INDEX "payload_locked_documents_rels_content_sections_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("content_sections_id");
  UPDATE payload.pages AS page
  SET academics_content_id = source.id
  FROM payload.content_sections AS source
  WHERE page.slug = 'ml-fundamentals' AND source.key = 'f2f';

  UPDATE payload._pages_v AS version
  SET version_academics_content_id = source.id
  FROM payload.content_sections AS source
  WHERE version.version_slug = 'ml-fundamentals' AND source.key = 'f2f';

  ALTER TABLE "payload"."pages" DROP COLUMN "academics_hero_eyebrow";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_hero_title";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_hero_title_continuation";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_hero_explore_label";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_hero_archive_label";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_introduction_heading";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_introduction_description";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_introduction_foundations_description";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_introduction_frontiers_description";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_introduction_image";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_introduction_image_alt";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_workshops_heading";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_workshops_description";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_workshops_notice";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_kickoff_title";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_kickoff_track";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_kickoff_description";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_kickoff_date";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_kickoff_date_time";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_kickoff_time";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_kickoff_location";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_kickoff_resources_slides";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_kickoff_resources_recording";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_kickoff_resources_code";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_faq_heading";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_team_heading";
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_team_notice";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_hero_eyebrow";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_hero_title";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_hero_title_continuation";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_hero_explore_label";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_hero_archive_label";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_introduction_heading";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_introduction_description";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_introduction_foundations_description";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_introduction_frontiers_description";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_introduction_image";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_introduction_image_alt";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_workshops_heading";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_workshops_description";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_workshops_notice";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_kickoff_title";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_kickoff_track";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_kickoff_description";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_kickoff_date";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_kickoff_date_time";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_kickoff_time";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_kickoff_location";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_kickoff_resources_slides";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_kickoff_resources_recording";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_kickoff_resources_code";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_faq_heading";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_team_heading";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_team_notice";`)
}
