import { sql } from '@payloadcms/db-postgres'
import type { MigrateDownArgs, MigrateUpArgs } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DELETE FROM "payload"."payload_locked_documents" AS locks
  USING "payload"."payload_locked_documents_rels" AS rels
  WHERE rels."parent_id" = locks."id"
    AND rels."path" = 'document'
    AND rels."proofs_id" IS NOT NULL;
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "proofs_id";
  DROP TABLE "payload"."proofs";
  DROP TYPE "payload"."enum_proofs_status";`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "payload"."enum_proofs_status" AS ENUM('draft', 'published');
  CREATE TABLE "payload"."proofs" (
    "id" serial PRIMARY KEY NOT NULL,
    "title" varchar NOT NULL,
    "message" varchar NOT NULL,
    "status" "payload"."enum_proofs_status" DEFAULT 'draft' NOT NULL,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "proofs_id" integer;
  CREATE INDEX "proofs_updated_at_idx" ON "payload"."proofs" USING btree ("updated_at");
  CREATE INDEX "proofs_created_at_idx" ON "payload"."proofs" USING btree ("created_at");
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_proofs_fk" FOREIGN KEY ("proofs_id") REFERENCES "payload"."proofs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_proofs_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("proofs_id");`)
}
