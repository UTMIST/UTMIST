# Academics content in Payload

The existing `pages` record for `ml-fundamentals` contains the editable Academics fields. The page holds hero and introduction copy,
ordered workshop topics and sessions, resource links, FAQs, and team profiles.
Edit the introduction, FAQs, and team in the Academics tabs. The renderer uses the Academics template's section order. A workshop resource
appears only when its Slides, Recording, or Code field has a link.

Payload drafts and version history cover the entire page. Use **Save Draft**
to keep edits private and **Publish** to update the next public request.
The public reader loads the published page without editor credentials.
CMS editors share the existing permissions.

Workshop start and end fields accept dates and times; the site displays them
in Toronto time. Older workshops keep their existing date and time text until
an editor sets the new fields.

Follow [Payload local setup](Payload.md#local-setup) and run `npm run payload:seed`.
Enable `CMS-Access` and `Web-Redesign` for local testing. The seed uses sample
material for design review and adds a draft to an older empty Academics page.

## Preview

Apply [pending Payload migrations](Payload.md#hosted-migrations) to the shared testing database. In **Pages**,
open `ml-fundamentals` and publish the Academics content. An older empty page
can be initialized with the same seed. Use the Vercel Toolbar to enable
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
