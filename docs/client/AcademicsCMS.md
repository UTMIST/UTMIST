# Academics content in Payload

The existing `pages` record for `ml-fundamentals` contains the editable Academics fields. The page holds hero and introduction copy,
ordered workshop topics and sessions, resource links, FAQs, and team profiles.
Edit the introduction, FAQs, and team in the Academics tabs. The renderer uses the Academics template's section order. A workshop resource
appears only when its Slides, Recording, or Code field has a link.

Payload drafts and version history cover the entire page. Use **Save Draft**
to keep edits private and **Publish** to update the next public request.
The public reader loads the published page without editor credentials.
CMS editors share the existing permissions.

Use Node 24 and a disposable local Postgres database. Apply the Payload migrations,
run `npm run payload:seed` and `npm run payload:seed:home`, and turn on the
local `CMS-Access` and `Web-Redesign` fixtures.
Visit `/ml-fundamentals` to see the page and `/cms` to edit the record.
The seed uses sample material for design review. Published archive materials remain
at `/ml-fundamentals/2025`.

## Preview

Apply pending Payload migrations to the shared testing database. In **Pages**,
open `ml-fundamentals` and publish the Academics content. An older empty page
can be initialized with the seed below. Use the Vercel Toolbar to enable
`Web-Redesign` and `CMS-Access` for the test browser. Edit and publish a field
in Payload, then reload `/ml-fundamentals` to verify the change. Save a draft
and confirm the route still shows the published value.
With the redesign on and CMS access off, the route displays bundled content.
Production uses bundled content for the redesign.

The consolidation copies published F2F content to Pages. Earlier Content Sections
drafts and versions remain in the `payload.retired_sections*` and
`payload.retired_section_v*` tables for database recovery. Serial positions
are saved with the archive so local schema sync leaves those tables alone. If a database
has an older Academics page with empty fields, the public seed adds a draft.
Review and publish it to replace the bundled content.
