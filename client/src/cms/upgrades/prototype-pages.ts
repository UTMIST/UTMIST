import { type MigrateUpArgs, sql } from "@payloadcms/db-postgres";

import { up as addCollections } from "../migrations/20261123_224340_cms_collections.ts";
import { up as fixCollections } from "../migrations/20261125_230544_review_fixes.ts";
import { up as addHomeSections } from "../migrations/20261126_202409_home_sections.ts";
import { up as addAcademicsSections } from "../migrations/20261202_022152_academics_sections.ts";
import { up as consolidatePageContent } from "../migrations/20261202_035500_consolidate_page_content.ts";
import { up as archiveSequenceState } from "../migrations/20261203_215433_archive_sequence_state.ts";
import { seedPublicContent, type SeedPayload } from "../seed-public-content.ts";
import { homeEventSlugs } from "../seeds/seed-home.ts";
import { homePageSchema, withHomeRelationships } from "../../shared/lib/content/home-page.ts";
import { sponsorAssetsBySource } from "../../shared/lib/content/page-assets.ts";

const canonicalMigrations = [
  ["20261123_224340_cms_collections", addCollections],
  ["20261125_230544_review_fixes", fixCollections],
  ["20261126_202409_home_sections", addHomeSections],
  ["20261202_022152_academics_sections", addAcademicsSections],
  ["20261202_035500_consolidate_page_content", consolidatePageContent],
  ["20261203_215433_archive_sequence_state", archiveSequenceState],
] as const;

const blockTables = [
  "hero", "about", "impact", "mission", "sponsors", "events", "startups", "faq",
  "hero_links", "impact_statistics", "startups_benefits", "faq_items",
];

const qualified = (name: string) => sql`payload.${sql.identifier(name)}`;

async function archivePrototype({ db }: MigrateUpArgs) {
  await db.execute(sql`
    DO $archive$
    DECLARE object record;
    BEGIN
      FOR object IN
        SELECT i.indexrelid AS oid, x.relname AS name
        FROM pg_index i JOIN pg_class x ON x.oid = i.indexrelid
        JOIN pg_class t ON t.oid = i.indrelid JOIN pg_namespace n ON n.oid = t.relnamespace
        WHERE n.nspname = 'payload' AND (
          t.relname IN ('pages', '_pages_v') OR t.relname ~ '^(_pages_v|pages)_blocks_'
        )
      LOOP
        EXECUTE format('ALTER INDEX payload.%I RENAME TO %I', object.name, 'pr518_idx_' || object.oid);
      END LOOP;
      FOR object IN
        SELECT c.oid, c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'payload' AND c.relkind = 'S'
          AND (c.relname IN ('pages_id_seq', '_pages_v_id_seq') OR c.relname ~ '^(_pages_v|pages)_blocks_')
      LOOP
        EXECUTE format('ALTER SEQUENCE payload.%I RENAME TO %I', object.name, 'pr518_seq_' || object.oid);
      END LOOP;
      FOR object IN
        SELECT c.relname AS name FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'payload' AND c.relkind = 'r'
          AND (c.relname IN ('pages', '_pages_v') OR c.relname ~ '^(_pages_v|pages)_blocks_')
      LOOP
        EXECUTE format('ALTER TABLE payload.%I RENAME TO %I', object.name, 'pr518_' || object.name);
      END LOOP;
      FOR object IN
        SELECT t.typname AS name FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
        WHERE n.nspname = 'payload' AND t.typtype = 'e' AND t.typname ~ '^enum_(_pages_v|pages)_'
      LOOP
        EXECUTE format('ALTER TYPE payload.%I RENAME TO %I', object.name, 'pr518_' || object.name);
      END LOOP;
    END
    $archive$;

    ALTER TABLE payload.payload_locked_documents_rels RENAME COLUMN pages_id TO pr518_pages_id;
    ALTER TABLE payload.payload_locked_documents_rels
      RENAME CONSTRAINT payload_locked_documents_rels_pages_fk TO pr518_lock_pages_fk;
    ALTER INDEX payload.payload_locked_documents_rels_pages_id_idx RENAME TO pr518_lock_pages_idx;
  `);
}

async function copyPageRows({ db }: MigrateUpArgs) {
  await db.execute(sql`
    INSERT INTO payload.pages (id, title, slug, template, updated_at, created_at, _status)
    SELECT id, title, slug, 'home', updated_at, created_at, _status::text::payload.enum_pages_status
    FROM payload.pr518_pages;

    INSERT INTO payload._pages_v
      (id, parent_id, version_title, version_slug, version_template, version_updated_at,
       version_created_at, version__status, created_at, updated_at, latest)
    SELECT id, parent_id, version_title, version_slug, 'home', version_updated_at,
      version_created_at, version__status::text::payload.enum__pages_v_version_status,
      created_at, updated_at, latest
    FROM payload.pr518__pages_v;

    UPDATE payload.payload_locked_documents_rels SET pages_id = pr518_pages_id
    WHERE pr518_pages_id IS NOT NULL;
    ALTER TABLE payload.payload_locked_documents_rels DROP COLUMN pr518_pages_id;
  `);

  for (const prefix of ["pages_blocks_", "_pages_v_blocks_"]) {
    for (const block of blockTables) {
      const table = prefix + block;
      const archived = "pr518_" + table;
      const { rows } = await db.execute<{ attname: string }>(sql`
        SELECT target.attname FROM pg_attribute target
        JOIN pg_attribute source ON source.attname = target.attname
        WHERE target.attrelid = ${"payload." + table}::regclass
          AND source.attrelid = ${"payload." + archived}::regclass
          AND target.attnum > 0 AND NOT target.attisdropped AND NOT source.attisdropped
        ORDER BY target.attnum
      `);
      const columns = sql.join(rows.map(({ attname }) => sql.identifier(attname)), sql`, `);
      await db.execute(sql`INSERT INTO ${qualified(table)} (${columns}) SELECT ${columns} FROM ${qualified(archived)}`);
    }
  }

  // Copied serial IDs must not be reused by later editor writes.
  for (const table of ["pages", "_pages_v", ...blockTables.map(block => "_pages_v_blocks_" + block)]) {
    await db.execute(sql`
      SELECT setval(pg_get_serial_sequence(${"payload." + table}, 'id'), COALESCE(max(id), 1), count(*) > 0)
      FROM ${qualified(table)}
    `);
  }
}

async function transferEvents({ db, payload, req }: MigrateUpArgs) {
  const { rows: items } = await db.execute<{
    id: string; artwork: keyof typeof homeEventSlugs; title: string; description: string; href: string;
  }>(sql`
    SELECT id, artwork, title, description, href
    FROM payload.pr518_pages_blocks_events_items
    ORDER BY _order, id
  `);
  const firstByArtwork = new Map<string, number>();
  await db.execute(sql`CREATE TEMP TABLE pr518_event_map (row_id text PRIMARY KEY, artwork text, event_id integer) ON COMMIT DROP`);
  for (const item of items) {
    const base = homeEventSlugs[item.artwork];
    const slug = firstByArtwork.has(item.artwork) ? `home-${base}-${item.id.toLowerCase()}` : base;
    const { docs: [existing] } = await payload.find({ collection: "events", where: { slug: { equals: slug } }, limit: 1, req });
    const data = { slug, kind: "program" as const, title: item.title, summary: item.description, destinationUrl: item.href, _status: "published" as const };
    const event = existing
      ? await payload.update({ collection: "events", id: existing.id, data, req })
      : await payload.create({ collection: "events", data, req });
    if (!firstByArtwork.has(item.artwork)) firstByArtwork.set(item.artwork, event.id);
    await db.execute(sql`INSERT INTO pr518_event_map VALUES (${item.id}, ${item.artwork}, ${event.id})`);
  }

  // Older or draft-only placements use the current shared event for that artwork.
  for (const [artwork, slug] of Object.entries(homeEventSlugs)) {
    const { docs: [existing] } = await payload.find({ collection: "events", where: { slug: { equals: slug } }, limit: 1, req });
    const { rows: [old] } = existing ? { rows: [] } : await db.execute<{ title: string; description: string | null; href: string | null }>(sql`
      SELECT item.title, item.description, item.href
      FROM payload.pr518__pages_v_blocks_events_items item
      JOIN payload.pr518__pages_v_blocks_events section ON section.id = item._parent_id
      JOIN payload.pr518__pages_v version ON version.id = section._parent_id
      WHERE item.artwork::text = ${artwork} AND item.title IS NOT NULL
      ORDER BY version.created_at DESC, version.id DESC, item._order
      LIMIT 1
    `);
    const event = existing ?? (old && await payload.create({
      collection: "events", draft: true, req,
      data: { slug, kind: "program", title: old.title, summary: old.description ?? undefined, destinationUrl: old.href },
    }));
    if (event) await db.execute(sql`INSERT INTO pr518_event_map VALUES (${"artwork:" + artwork}, ${artwork}, ${event.id})`);
  }
  await db.execute(sql`
    INSERT INTO payload.pages_blocks_events_items (_order, _parent_id, id, event_id, category, artwork, image_alt)
    SELECT old._order, old._parent_id, old.id, mapped.event_id, old.category,
      old.artwork::text::payload.enum_pages_blocks_events_items_artwork, old.image_alt
    FROM payload.pr518_pages_blocks_events_items old
    JOIN pr518_event_map mapped ON mapped.row_id = old.id;

    INSERT INTO payload._pages_v_blocks_events_items (_order, _parent_id, id, event_id, category, artwork, image_alt, _uuid)
    SELECT old._order, old._parent_id, old.id, COALESCE(placement.event_id, fallback.event_id), old.category,
      old.artwork::text::payload.enum__pages_v_blocks_events_items_artwork, old.image_alt, old._uuid
    FROM payload.pr518__pages_v_blocks_events_items old
    LEFT JOIN pr518_event_map placement ON placement.row_id = old._uuid AND placement.artwork = old.artwork::text
    LEFT JOIN pr518_event_map fallback ON fallback.row_id = 'artwork:' || old.artwork::text;

    SELECT setval(pg_get_serial_sequence('payload._pages_v_blocks_events_items', 'id'), COALESCE(max(id), 1), count(*) > 0)
    FROM payload._pages_v_blocks_events_items;
  `);
  return items.length;
}

async function transferSponsors({ db, payload, req }: MigrateUpArgs) {
  const { rows } = await db.execute<{ asset: string; alt: string; href: string }>(sql`
    SELECT asset, alt, href FROM payload.pr518_pages_blocks_sponsors_items ORDER BY _order, id
  `);
  const sponsors = new Map(rows.map(row => [row.asset, row]));
  const { docs: partners } = await payload.find({ collection: "partners", depth: 1, pagination: false, req });
  for (const partner of partners) {
    if (!partner.logo || typeof partner.logo !== "object") continue;
    const asset = sponsorAssetsBySource[partner.logo.source as keyof typeof sponsorAssetsBySource];
    const sponsor = sponsors.get(asset);
    if (!sponsor && !partner.showOnHome) continue;
    if (sponsor) {
      const website = new URL(sponsor.href, "https://www.utmist.ca").href;
      await payload.update({ collection: "media", id: partner.logo.id, data: { altText: sponsor.alt, _status: "published" }, req });
      await payload.update({ collection: "partners", id: partner.id, data: { website, showOnHome: true, _status: "published" }, req });
    } else {
      await payload.update({ collection: "partners", id: partner.id, data: { showOnHome: false, _status: "published" }, req });
    }
  }
  return rows.length;
}

export async function upgradePrototypePages(args: MigrateUpArgs) {
  const { db, payload, req } = args;
  await db.execute(sql`
    SET LOCAL lock_timeout = '5s';
    LOCK TABLE payload.payload_migrations IN EXCLUSIVE MODE;
  `);
  const { rows: history } = await db.execute<{ name: string; batch: number }>(sql`SELECT name, batch FROM payload.payload_migrations`);
  const applied = new Set(history.map(({ name }) => name));
  if (!applied.has("20261110_201709_page_drafts")
    || !applied.has("20261109_200647_page_collections")
    || canonicalMigrations.some(([name]) => applied.has(name))
    || history.some(({ batch }) => batch === -1)) {
    throw new Error("Expected the PR #518 prototype migration history and no shared-collection migration.");
  }

  await db.execute(sql`LOCK TABLE payload.pages, payload._pages_v IN ACCESS EXCLUSIVE MODE`);
  const { rows: [source] } = await db.execute<{ pages: number; published: number; other_versions: number }>(sql`
    SELECT
      (SELECT count(*)::int FROM payload.pages) AS pages,
      (SELECT count(*)::int FROM payload.pages WHERE slug = 'home' AND _status = 'published') AS published,
      (SELECT count(*)::int FROM payload._pages_v WHERE version_slug IS DISTINCT FROM 'home') AS other_versions
  `);
  if (source.pages !== 1 || source.published !== 1 || source.other_versions !== 0) {
    throw new Error("Expected one published prototype Home and only Home versions.");
  }

  await archivePrototype(args);
  const batch = Math.max(...history.map(row => Number(row.batch))) + 1;
  for (const [name, migrate] of canonicalMigrations) {
    await migrate(args);
    await payload.create({ collection: "payload-migrations", data: { name, batch }, req });
  }
  await copyPageRows(args);

  const seed = payload as unknown as SeedPayload;
  const inTransaction = <T extends object>(options: T) => ({ ...options, req });
  await seedPublicContent({
    create: options => seed.create(inTransaction(options)),
    find: options => seed.find(inTransaction(options)),
    findGlobalVersions: options => seed.findGlobalVersions(inTransaction(options)),
    updateGlobal: options => seed.updateGlobal(inTransaction(options)),
  });

  const eventCount = await transferEvents(args);
  const sponsorCount = await transferSponsors(args);
  const { docs: [published] } = await payload.find({
    collection: "pages", where: { slug: { equals: "home" } },
    depth: 1, draft: false, overrideAccess: false, limit: 1, req,
  });
  const { docs: partners } = await payload.find({
    collection: "partners", where: { showOnHome: { equals: true } },
    depth: 1, draft: false, overrideAccess: false, pagination: false, req,
  });
  const home = homePageSchema.parse(withHomeRelationships(published, partners));
  if (home.events.items.length !== eventCount || home.sponsors.items.length !== sponsorCount) {
    throw new Error("The upgraded Home would omit a published prototype event or sponsor.");
  }
}
