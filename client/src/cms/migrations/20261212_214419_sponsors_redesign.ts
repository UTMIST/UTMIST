import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Capture the Desktop 10 defaults at migration time. Only the new fields and tables
// are backfilled, so existing copy, placements, prices, and publication state are preserved.
const groups = sql`VALUES
    (1, 'Hiring'),
    (2, 'Events'),
    (3, 'Projects'),
    (4, 'Visibility'),
    (5, 'Access')`
const benefits = sql`VALUES
    (1, 1, 'Curated resume book'),
    (1, 2, 'Early resume access'),
    (1, 3, 'Job placement pipeline'),
    (2, 1, 'Booth at our events'),
    (2, 2, 'Sponsor a workshop'),
    (2, 3, 'Flagship event perks'),
    (3, 1, 'Pro bono ML project'),
    (3, 2, 'Custom mini co-op, case comp or hackathon'),
    (4, 1, 'Spotlight on promotional materials'),
    (4, 2, 'Social media features'),
    (4, 3, 'Named research award'),
    (5, 1, 'Private workshops & networking'),
    (5, 2, 'Strategic advisory'),
    (5, 3, 'Beta-test with UofT students')`
const links = sql`VALUES
    (1, 'Explore our projects', '/projects'),
    (2, 'Explore our events', '/events')`

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "payload"."pages_sponsors_option_groups_benefits" (
    "_order" integer NOT NULL,
    "_parent_id" varchar NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "benefit" varchar
  );

  CREATE TABLE "payload"."pages_sponsors_option_groups" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "name" varchar
  );

  CREATE TABLE "payload"."pages_sponsors_related_links" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" varchar PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar
  );

  CREATE TABLE "payload"."_pages_v_version_sponsors_option_groups_benefits" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "benefit" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "payload"."_pages_v_version_sponsors_option_groups" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "name" varchar,
    "_uuid" varchar
  );

  CREATE TABLE "payload"."_pages_v_version_sponsors_related_links" (
    "_order" integer NOT NULL,
    "_parent_id" integer NOT NULL,
    "id" serial PRIMARY KEY NOT NULL,
    "label" varchar,
    "href" varchar,
    "_uuid" varchar
  );

  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_hero_heading" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_hero_description" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_sponsor_button_label" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_network_heading" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_network_description" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_options_heading" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_flexible_heading" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_flexible_description" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_learn_more_heading" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_contact_heading" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_contact_description" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_contact_email" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "sponsors_contact_button_label" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_hero_heading" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_hero_description" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_sponsor_button_label" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_network_heading" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_network_description" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_options_heading" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_flexible_heading" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_flexible_description" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_learn_more_heading" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_contact_heading" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_contact_description" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_contact_email" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_sponsors_contact_button_label" varchar;
  ALTER TABLE "payload"."pages_sponsors_option_groups_benefits" ADD CONSTRAINT "pages_sponsors_option_groups_benefits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_sponsors_option_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_sponsors_option_groups" ADD CONSTRAINT "pages_sponsors_option_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_sponsors_related_links" ADD CONSTRAINT "pages_sponsors_related_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_sponsors_option_groups_benefits" ADD CONSTRAINT "_pages_v_version_sponsors_option_groups_benefits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v_version_sponsors_option_groups"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_sponsors_option_groups" ADD CONSTRAINT "_pages_v_version_sponsors_option_groups_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_version_sponsors_related_links" ADD CONSTRAINT "_pages_v_version_sponsors_related_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_sponsors_option_groups_benefits_order_idx" ON "payload"."pages_sponsors_option_groups_benefits" USING btree ("_order");
  CREATE INDEX "pages_sponsors_option_groups_benefits_parent_id_idx" ON "payload"."pages_sponsors_option_groups_benefits" USING btree ("_parent_id");
  CREATE INDEX "pages_sponsors_option_groups_order_idx" ON "payload"."pages_sponsors_option_groups" USING btree ("_order");
  CREATE INDEX "pages_sponsors_option_groups_parent_id_idx" ON "payload"."pages_sponsors_option_groups" USING btree ("_parent_id");
  CREATE INDEX "pages_sponsors_related_links_order_idx" ON "payload"."pages_sponsors_related_links" USING btree ("_order");
  CREATE INDEX "pages_sponsors_related_links_parent_id_idx" ON "payload"."pages_sponsors_related_links" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_sponsors_option_groups_benefits_order_idx" ON "payload"."_pages_v_version_sponsors_option_groups_benefits" USING btree ("_order");
  CREATE INDEX "_pages_v_version_sponsors_option_groups_benefits_parent_id_idx" ON "payload"."_pages_v_version_sponsors_option_groups_benefits" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_sponsors_option_groups_order_idx" ON "payload"."_pages_v_version_sponsors_option_groups" USING btree ("_order");
  CREATE INDEX "_pages_v_version_sponsors_option_groups_parent_id_idx" ON "payload"."_pages_v_version_sponsors_option_groups" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_version_sponsors_related_links_order_idx" ON "payload"."_pages_v_version_sponsors_related_links" USING btree ("_order");
  CREATE INDEX "_pages_v_version_sponsors_related_links_parent_id_idx" ON "payload"."_pages_v_version_sponsors_related_links" USING btree ("_parent_id");`)
  await db.execute(sql`
    UPDATE payload.pages
    SET sponsors_hero_heading = 'Become a Sponsor',
      sponsors_hero_description = 'Support the next generation of machine learning talent',
      sponsors_sponsor_button_label = 'Sponsor Us',
      sponsors_network_heading = 'Join our growing network of sponsors',
      sponsors_network_description = 'We’re grateful to the sponsors and partners who have supported UTMIST events and projects. We look forward to building even more partnerships to make our initiatives and community possible.',
      sponsors_options_heading = 'Customize your sponsorship',
      sponsors_flexible_heading = 'More ways to work together',
      sponsors_flexible_description = 'Tell us what you’re after and we’ll shape the partnership around it.',
      sponsors_learn_more_heading = 'Learn more about UTMIST',
      sponsors_contact_heading = 'Get in touch with us',
      sponsors_contact_description = 'Contact us to discuss your specific needs. We look forward to partnering with you!',
      sponsors_contact_email = 'partnerships@utmist.skule.ca',
      sponsors_contact_button_label = 'Send an email'
    WHERE template = 'sponsors';

    UPDATE payload._pages_v
    SET version_sponsors_hero_heading = 'Become a Sponsor',
      version_sponsors_hero_description = 'Support the next generation of machine learning talent',
      version_sponsors_sponsor_button_label = 'Sponsor Us',
      version_sponsors_network_heading = 'Join our growing network of sponsors',
      version_sponsors_network_description = 'We’re grateful to the sponsors and partners who have supported UTMIST events and projects. We look forward to building even more partnerships to make our initiatives and community possible.',
      version_sponsors_options_heading = 'Customize your sponsorship',
      version_sponsors_flexible_heading = 'More ways to work together',
      version_sponsors_flexible_description = 'Tell us what you’re after and we’ll shape the partnership around it.',
      version_sponsors_learn_more_heading = 'Learn more about UTMIST',
      version_sponsors_contact_heading = 'Get in touch with us',
      version_sponsors_contact_description = 'Contact us to discuss your specific needs. We look forward to partnering with you!',
      version_sponsors_contact_email = 'partnerships@utmist.skule.ca',
      version_sponsors_contact_button_label = 'Send an email'
    WHERE version_template = 'sponsors';
  `)

  await db.execute(sql`
    INSERT INTO payload.pages_sponsors_option_groups (_order, _parent_id, id, name)
    SELECT entry.position, page.id, left(md5('sponsors-group:' || page.id || ':' || entry.position), 24), entry.name
    FROM payload.pages AS page CROSS JOIN (${groups}) AS entry(position, name)
    WHERE page.template = 'sponsors'
  `)
  await db.execute(sql`
    INSERT INTO payload.pages_sponsors_option_groups_benefits (_order, _parent_id, id, benefit)
    SELECT entry.position, option_group.id,
      left(md5('sponsors-benefit:' || option_group.id || ':' || entry.position), 24), entry.benefit
    FROM payload.pages_sponsors_option_groups AS option_group
    JOIN (${benefits}) AS entry(group_position, position, benefit) ON entry.group_position = option_group._order
  `)
  await db.execute(sql`
    INSERT INTO payload.pages_sponsors_related_links (_order, _parent_id, id, label, href)
    SELECT entry.position, page.id, left(md5('sponsors-link:' || page.id || ':' || entry.position), 24), entry.label, entry.href
    FROM payload.pages AS page CROSS JOIN (${links}) AS entry(position, label, href)
    WHERE page.template = 'sponsors'
  `)

  await db.execute(sql`
    INSERT INTO payload._pages_v_version_sponsors_option_groups (_order, _parent_id, name, _uuid)
    SELECT entry.position, version.id, entry.name,
      left(md5('sponsors-group:' || version.parent_id || ':' || entry.position), 24)
    FROM payload._pages_v AS version CROSS JOIN (${groups}) AS entry(position, name)
    WHERE version.version_template = 'sponsors'
  `)
  await db.execute(sql`
    INSERT INTO payload._pages_v_version_sponsors_option_groups_benefits (_order, _parent_id, benefit, _uuid)
    SELECT entry.position, option_group.id, entry.benefit,
      left(md5('sponsors-benefit:' || option_group._uuid || ':' || entry.position), 24)
    FROM payload._pages_v_version_sponsors_option_groups AS option_group
    JOIN (${benefits}) AS entry(group_position, position, benefit) ON entry.group_position = option_group._order
  `)
  await db.execute(sql`
    INSERT INTO payload._pages_v_version_sponsors_related_links (_order, _parent_id, label, href, _uuid)
    SELECT entry.position, version.id, entry.label, entry.href,
      left(md5('sponsors-link:' || version.parent_id || ':' || entry.position), 24)
    FROM payload._pages_v AS version CROSS JOIN (${links}) AS entry(position, label, href)
    WHERE version.version_template = 'sponsors'
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."pages_sponsors_option_groups_benefits" CASCADE;
  DROP TABLE "payload"."pages_sponsors_option_groups" CASCADE;
  DROP TABLE "payload"."pages_sponsors_related_links" CASCADE;
  DROP TABLE "payload"."_pages_v_version_sponsors_option_groups_benefits" CASCADE;
  DROP TABLE "payload"."_pages_v_version_sponsors_option_groups" CASCADE;
  DROP TABLE "payload"."_pages_v_version_sponsors_related_links" CASCADE;
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_hero_heading";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_hero_description";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_sponsor_button_label";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_network_heading";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_network_description";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_options_heading";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_flexible_heading";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_flexible_description";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_learn_more_heading";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_contact_heading";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_contact_description";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_contact_email";
  ALTER TABLE "payload"."pages" DROP COLUMN "sponsors_contact_button_label";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_hero_heading";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_hero_description";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_sponsor_button_label";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_network_heading";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_network_description";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_options_heading";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_flexible_heading";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_flexible_description";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_learn_more_heading";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_contact_heading";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_contact_description";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_contact_email";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_sponsors_contact_button_label";`)
}
