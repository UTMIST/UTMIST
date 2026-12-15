import { sql, type MigrateDownArgs, type MigrateUpArgs } from "@payloadcms/db-postgres";

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    CREATE TABLE payload.retired_section_sequence_state (
      table_name text PRIMARY KEY,
      sequence_name text NOT NULL,
      last_value bigint NOT NULL,
      is_called boolean NOT NULL
    );

    -- Drizzle's table filter does not filter standalone sequences. Retired
    -- rows keep their IDs, and rollback restores the exact serial position.
    DO $$
    DECLARE
      archive record;
      sequence_position record;
    BEGIN
      FOR archive IN
        SELECT tablename, pg_get_serial_sequence(format('payload.%I', tablename), 'id')::regclass AS sequence
        FROM pg_tables
        WHERE schemaname = 'payload'
          AND starts_with(tablename, 'retired_section')
          AND tablename <> 'retired_section_sequence_state'
      LOOP
        IF archive.sequence IS NOT NULL THEN
          EXECUTE format('SELECT last_value, is_called FROM %s', archive.sequence)
            INTO sequence_position;
          INSERT INTO payload.retired_section_sequence_state
          SELECT archive.tablename, relname, sequence_position.last_value, sequence_position.is_called
          FROM pg_class
          WHERE oid = archive.sequence;
          EXECUTE format('ALTER TABLE payload.%I ALTER COLUMN id DROP DEFAULT', archive.tablename);
          EXECUTE format('DROP SEQUENCE %s', archive.sequence);
        END IF;
      END LOOP;
    END $$;
  `);
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DO $$
    DECLARE
      archive record;
      qualified_sequence text;
    BEGIN
      FOR archive IN SELECT * FROM payload.retired_section_sequence_state LOOP
        qualified_sequence := format('payload.%I', archive.sequence_name);
        EXECUTE format('CREATE SEQUENCE %s AS integer OWNED BY payload.%I.id', qualified_sequence, archive.table_name);
        PERFORM setval(qualified_sequence::regclass, archive.last_value, archive.is_called);
        EXECUTE format('ALTER TABLE payload.%I ALTER COLUMN id SET DEFAULT nextval(%L::regclass)',
          archive.table_name, qualified_sequence);
      END LOOP;
    END $$;

    DROP TABLE payload.retired_section_sequence_state;
  `);
}
