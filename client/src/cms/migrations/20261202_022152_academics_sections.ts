import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."f2f_session_track" AS ENUM('Foundations', 'Frontiers');
  CREATE TYPE "payload"."f2f_kickoff_track" AS ENUM('Foundations', 'Frontiers');
  CREATE TYPE "payload"."enum__content_sections_v_version_status" AS ENUM('draft', 'published');
  CREATE TABLE "payload"."content_sections_academics_topics_sessions" (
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

  CREATE TABLE "payload"."content_sections_academics_topics" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar,
    "title" varchar
  );

  CREATE TABLE "payload"."content_sections_academics_faqs" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "question" varchar,
    "answer" varchar,
    "href" varchar,
    "link_label" varchar
  );

  CREATE TABLE "payload"."content_sections_academics_team" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "name" varchar,
    "role" varchar,
    "image" varchar,
    "is_director" boolean DEFAULT false
  );

  CREATE TABLE "payload"."_content_sections_v_version_statistics" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "number" varchar,
    "description" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "payload"."_content_sections_v_version_academics_topics_sessions" (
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

  CREATE TABLE "payload"."_content_sections_v_version_academics_topics" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "label" varchar,
    "title" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "payload"."_content_sections_v_version_academics_faqs" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "question" varchar,
    "answer" varchar,
    "href" varchar,
    "link_label" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "payload"."_content_sections_v_version_academics_team" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar,
    "role" varchar,
    "image" varchar,
    "is_director" boolean DEFAULT false,
    "_uuid" varchar
  );

  CREATE TABLE "payload"."_content_sections_v" (
    "id" serial PRIMARY KEY NOT NULL,
    "parent_id" integer,
    "version_key" varchar,
    "version_heading" varchar,
    "version_description" varchar,
    "version_status" "payload"."enum__content_sections_v_version_status" DEFAULT 'draft',
    "version_academics_hero_eyebrow" varchar,
    "version_academics_hero_title" varchar,
    "version_academics_hero_title_continuation" varchar,
    "version_academics_hero_explore_label" varchar,
    "version_academics_hero_archive_label" varchar,
    "version_academics_introduction_heading" varchar,
    "version_academics_introduction_description" varchar,
    "version_academics_introduction_foundations_description" varchar,
    "version_academics_introduction_frontiers_description" varchar,
    "version_academics_introduction_image" varchar,
    "version_academics_introduction_image_alt" varchar,
    "version_academics_workshops_heading" varchar,
    "version_academics_workshops_description" varchar,
    "version_academics_workshops_notice" varchar,
    "version_academics_kickoff_title" varchar,
    "version_academics_kickoff_track" "payload"."f2f_kickoff_track",
    "version_academics_kickoff_description" varchar,
    "version_academics_kickoff_date" varchar,
    "version_academics_kickoff_date_time" varchar,
    "version_academics_kickoff_time" varchar,
    "version_academics_kickoff_location" varchar,
    "version_academics_kickoff_resources_slides" varchar,
    "version_academics_kickoff_resources_recording" varchar,
    "version_academics_kickoff_resources_code" varchar,
    "version_academics_faq_heading" varchar,
    "version_academics_team_heading" varchar,
    "version_academics_team_notice" varchar,
    "version_updated_at" timestamp(3) with time zone,
    "version_created_at" timestamp(3) with time zone,
    "version__status" "payload"."enum__content_sections_v_version_status" DEFAULT 'draft',
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "latest" boolean
  );

  ALTER TABLE "payload"."content_sections_statistics" ALTER COLUMN "number" DROP NOT NULL;
  ALTER TABLE "payload"."content_sections_statistics" ALTER COLUMN "description" DROP NOT NULL;
  ALTER TABLE "payload"."content_sections" ALTER COLUMN "key" DROP NOT NULL;
  ALTER TABLE "payload"."content_sections" ALTER COLUMN "heading" DROP NOT NULL;
  ALTER TABLE "payload"."content_sections" ALTER COLUMN "status" DROP NOT NULL;
  ALTER TABLE "payload"."pages" ADD COLUMN "academics_content_id" integer;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_academics_content_id" integer;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_hero_eyebrow" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_hero_title" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_hero_title_continuation" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_hero_explore_label" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_hero_archive_label" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_introduction_heading" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_introduction_description" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_introduction_foundations_description" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_introduction_frontiers_description" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_introduction_image" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_introduction_image_alt" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_workshops_heading" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_workshops_description" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_workshops_notice" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_kickoff_title" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_kickoff_track" "payload"."f2f_kickoff_track";
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_kickoff_description" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_kickoff_date" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_kickoff_date_time" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_kickoff_time" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_kickoff_location" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_kickoff_resources_slides" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_kickoff_resources_recording" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_kickoff_resources_code" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_faq_heading" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_team_heading" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "academics_team_notice" varchar;
  ALTER TABLE "payload"."content_sections" ADD COLUMN "_status" "payload"."enum_content_sections_status" DEFAULT 'draft';
  ALTER TABLE "payload"."content_sections_academics_topics_sessions" ADD CONSTRAINT "content_sections_academics_topics_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."content_sections_academics_topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."content_sections_academics_topics" ADD CONSTRAINT "content_sections_academics_topics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."content_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."content_sections_academics_faqs" ADD CONSTRAINT "content_sections_academics_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."content_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."content_sections_academics_team" ADD CONSTRAINT "content_sections_academics_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."content_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_content_sections_v_version_statistics" ADD CONSTRAINT "_content_sections_v_version_statistics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_content_sections_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_content_sections_v_version_academics_topics_sessions" ADD CONSTRAINT "_content_sections_v_version_academics_topics_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_content_sections_v_version_academics_topics"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_content_sections_v_version_academics_topics" ADD CONSTRAINT "_content_sections_v_version_academics_topics_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_content_sections_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_content_sections_v_version_academics_faqs" ADD CONSTRAINT "_content_sections_v_version_academics_faqs_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_content_sections_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_content_sections_v_version_academics_team" ADD CONSTRAINT "_content_sections_v_version_academics_team_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_content_sections_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_content_sections_v" ADD CONSTRAINT "_content_sections_v_parent_id_content_sections_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."content_sections"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "content_sections_academics_topics_sessions_order_idx" ON "payload"."content_sections_academics_topics_sessions" USING btree ("_order");
  CREATE INDEX "content_sections_academics_topics_sessions_parent_id_idx" ON "payload"."content_sections_academics_topics_sessions" USING btree ("_parent_id");
  CREATE INDEX "content_sections_academics_topics_order_idx" ON "payload"."content_sections_academics_topics" USING btree ("_order");
  CREATE INDEX "content_sections_academics_topics_parent_id_idx" ON "payload"."content_sections_academics_topics" USING btree ("_parent_id");
  CREATE INDEX "content_sections_academics_faqs_order_idx" ON "payload"."content_sections_academics_faqs" USING btree ("_order");
  CREATE INDEX "content_sections_academics_faqs_parent_id_idx" ON "payload"."content_sections_academics_faqs" USING btree ("_parent_id");
  CREATE INDEX "content_sections_academics_team_order_idx" ON "payload"."content_sections_academics_team" USING btree ("_order");
  CREATE INDEX "content_sections_academics_team_parent_id_idx" ON "payload"."content_sections_academics_team" USING btree ("_parent_id");
  CREATE INDEX "_content_sections_v_version_statistics_order_idx" ON "payload"."_content_sections_v_version_statistics" USING btree ("_order");
  CREATE INDEX "_content_sections_v_version_statistics_parent_id_idx" ON "payload"."_content_sections_v_version_statistics" USING btree ("_parent_id");
  CREATE INDEX "_content_sections_v_version_academics_topics_sessions_order_idx" ON "payload"."_content_sections_v_version_academics_topics_sessions" USING btree ("_order");
  CREATE INDEX "_content_sections_v_version_academics_topics_sessions_parent_id_idx" ON "payload"."_content_sections_v_version_academics_topics_sessions" USING btree ("_parent_id");
  CREATE INDEX "_content_sections_v_version_academics_topics_order_idx" ON "payload"."_content_sections_v_version_academics_topics" USING btree ("_order");
  CREATE INDEX "_content_sections_v_version_academics_topics_parent_id_idx" ON "payload"."_content_sections_v_version_academics_topics" USING btree ("_parent_id");
  CREATE INDEX "_content_sections_v_version_academics_faqs_order_idx" ON "payload"."_content_sections_v_version_academics_faqs" USING btree ("_order");
  CREATE INDEX "_content_sections_v_version_academics_faqs_parent_id_idx" ON "payload"."_content_sections_v_version_academics_faqs" USING btree ("_parent_id");
  CREATE INDEX "_content_sections_v_version_academics_team_order_idx" ON "payload"."_content_sections_v_version_academics_team" USING btree ("_order");
  CREATE INDEX "_content_sections_v_version_academics_team_parent_id_idx" ON "payload"."_content_sections_v_version_academics_team" USING btree ("_parent_id");
  CREATE INDEX "_content_sections_v_parent_idx" ON "payload"."_content_sections_v" USING btree ("parent_id");
  CREATE INDEX "_content_sections_v_version_version_key_idx" ON "payload"."_content_sections_v" USING btree ("version_key");
  CREATE INDEX "_content_sections_v_version_version_updated_at_idx" ON "payload"."_content_sections_v" USING btree ("version_updated_at");
  CREATE INDEX "_content_sections_v_version_version_created_at_idx" ON "payload"."_content_sections_v" USING btree ("version_created_at");
  CREATE INDEX "_content_sections_v_version_version__status_idx" ON "payload"."_content_sections_v" USING btree ("version__status");
  CREATE INDEX "_content_sections_v_created_at_idx" ON "payload"."_content_sections_v" USING btree ("created_at");
  CREATE INDEX "_content_sections_v_updated_at_idx" ON "payload"."_content_sections_v" USING btree ("updated_at");
  CREATE INDEX "_content_sections_v_latest_idx" ON "payload"."_content_sections_v" USING btree ("latest");
  ALTER TABLE "payload"."pages" ADD CONSTRAINT "pages_academics_content_id_content_sections_id_fk" FOREIGN KEY ("academics_content_id") REFERENCES "payload"."content_sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_version_academics_content_id_content_sections_id_fk" FOREIGN KEY ("version_academics_content_id") REFERENCES "payload"."content_sections"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_academics_content_idx" ON "payload"."pages" USING btree ("academics_content_id");
  CREATE INDEX "_pages_v_version_version_academics_content_idx" ON "payload"."_pages_v" USING btree ("version_academics_content_id");
  CREATE INDEX "content_sections__status_idx" ON "payload"."content_sections" USING btree ("_status");
  UPDATE "payload"."content_sections" SET "_status" = 'published' WHERE "status" = 'published';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."content_sections_academics_topics_sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."content_sections_academics_topics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."content_sections_academics_faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."content_sections_academics_team" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v_version_statistics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v_version_academics_topics_sessions" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v_version_academics_topics" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v_version_academics_faqs" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v_version_academics_team" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_content_sections_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."content_sections_academics_topics_sessions" CASCADE;
  DROP TABLE "payload"."content_sections_academics_topics" CASCADE;
  DROP TABLE "payload"."content_sections_academics_faqs" CASCADE;
  DROP TABLE "payload"."content_sections_academics_team" CASCADE;
  DROP TABLE "payload"."_content_sections_v_version_statistics" CASCADE;
  DROP TABLE "payload"."_content_sections_v_version_academics_topics_sessions" CASCADE;
  DROP TABLE "payload"."_content_sections_v_version_academics_topics" CASCADE;
  DROP TABLE "payload"."_content_sections_v_version_academics_faqs" CASCADE;
  DROP TABLE "payload"."_content_sections_v_version_academics_team" CASCADE;
  DROP TABLE "payload"."_content_sections_v" CASCADE;
  ALTER TABLE "payload"."pages" DROP CONSTRAINT "pages_academics_content_id_content_sections_id_fk";

  ALTER TABLE "payload"."_pages_v" DROP CONSTRAINT "_pages_v_version_academics_content_id_content_sections_id_fk";

  DROP INDEX "payload"."pages_academics_content_idx";
  DROP INDEX "payload"."_pages_v_version_version_academics_content_idx";
  DROP INDEX "payload"."content_sections__status_idx";
  ALTER TABLE "payload"."content_sections_statistics" ALTER COLUMN "number" SET NOT NULL;
  ALTER TABLE "payload"."content_sections_statistics" ALTER COLUMN "description" SET NOT NULL;
  ALTER TABLE "payload"."content_sections" ALTER COLUMN "key" SET NOT NULL;
  ALTER TABLE "payload"."content_sections" ALTER COLUMN "heading" SET NOT NULL;
  ALTER TABLE "payload"."content_sections" ALTER COLUMN "status" SET NOT NULL;
  ALTER TABLE "payload"."pages" DROP COLUMN "academics_content_id";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_academics_content_id";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_hero_eyebrow";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_hero_title";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_hero_title_continuation";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_hero_explore_label";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_hero_archive_label";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_introduction_heading";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_introduction_description";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_introduction_foundations_description";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_introduction_frontiers_description";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_introduction_image";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_introduction_image_alt";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_workshops_heading";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_workshops_description";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_workshops_notice";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_kickoff_title";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_kickoff_track";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_kickoff_description";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_kickoff_date";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_kickoff_date_time";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_kickoff_time";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_kickoff_location";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_kickoff_resources_slides";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_kickoff_resources_recording";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_kickoff_resources_code";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_faq_heading";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_team_heading";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "academics_team_notice";
  ALTER TABLE "payload"."content_sections" DROP COLUMN "_status";
  DROP TYPE "payload"."f2f_session_track";
  DROP TYPE "payload"."f2f_kickoff_track";
  DROP TYPE "payload"."enum__content_sections_v_version_status";`)
}
