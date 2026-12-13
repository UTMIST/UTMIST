# Homepage content

The redesigned homepage reads one `pages` document with slug `home` through
the shared `readCmsContent` policy. Open **Pages → Home** in `/cms`.

## Source selection

| Environment | CMS-Access Off | CMS-Access On |
| --- | --- | --- |
| Standalone local development | Static homepage | Published Home page |
| Protected Vercel Preview | Static homepage | Published Home page |
| Production, Vercel Development, tests, standalone production | Static homepage | Static homepage |

`Web-Redesign` still selects the page layout. The redesigned layout consumes
all eight page sections. The legacy layout consumes the same page’s impact
section; its remaining sections retain their existing static sources.
`content-sections/home-impact` is no longer a homepage source. Existing records
are retained. When creating Home, the import carries forward the published
impact heading, description and statistics before saving the page as a draft.
Review those values before publishing. Existing Home sections and other page fields are preserved.

Missing, invalid, or unavailable CMS content raises an explicit error when
CMS is selected. It never silently substitutes static content. Eligible
requests are dynamic, so published edits appear after a reload without a
rebuild or redeploy. Production stays static under the shared policy.

## Collection and field map

| Section | Editable content |
| --- | --- |
| Hero | Eyebrow, heading, description, links |
| About | Eyebrow, heading, description, CTA, photo alt text and caption |
| Impact | Heading, optional description and ordered statistics |
| Mission | Eyebrow, heading, description and CTA |
| Supported By | Intro and CTA. Sponsors are queried from **Sponsorship → Sponsors and partners**. |
| Events | Intro, community statement, list heading, ordered Events relationships and card artwork |
| Startups | Intro, CTA and benefits |
| FAQ | Intro and questions/answers |

The Home document keeps `home` as both its slug and template. It must contain
exactly one of each section before publishing.
The Home editor displays its sections in place of generic Pages content fields.
Search and sharing metadata use the site's defaults.
Public reads validate the same section set and resolve published records. Section order in the editor
does not change the page layout; presentation stays in code. Drafts may be
incomplete while an editor works. Array entries use Payload’s row identities;
editors do not maintain React keys.

The shared schema is `client/src/shared/lib/content/home-page.ts`. The static
fallback and seed use `features/public-site/data/home-page.json` and the shared
`sponsors.json` roster, so there
is no separate seed snapshot to refresh. Other pages, including the careers
and events pages, remain under the #513 inventory.

## Media and presentation

In **Sponsorship → Sponsors and partners**, add a website, select an image
from **Website → Media**, check **Show on Home**, and publish. Supported By
lists matching published partners by name. Draft partners and unpublished,
missing, or unsupported logos are omitted. Logos may use the existing bundled
sponsor logos, a public path, or an HTTPS URL. Alt text comes from Media,
with the partner name as the default.

Home chooses which Events records to feature and their order. The linked
published record supplies the title and summary. Cards use the event's
destination URL or its registration URL when the destination is unavailable. Editors choose
the existing EigenAI, CUCAI, AI Squared, or GenAI artwork on the Home placement.
An unavailable event is omitted from the listing. The About photo stays in code
with editable alt text and caption.

Page history records copy and event selections. Partners, logos, and events
keep their own history. A restored page uses the currently published linked
records and sponsor selection.

## Publication and permissions

Pages uses Payload’s native drafts and versions. **Save Draft** retains the
last published page; **Publish** replaces it. **Unpublish** removes it from
public reads, so a CMS-enabled homepage then shows the explicit missing-content
failure. Review the page before publishing; editor login does not make the
public website display drafts.

Linked website editors need the `website-pages` Misty role to write pages,
read drafts, or read version history. Anonymous reads filter `_status: published`. The public adapter uses
`draft: false`, `overrideAccess: false`, and no user, request, or editor cookie.
The `CMS-Access` gate additionally protects the editor, REST, GraphQL and
server actions. See [editor permissions](Payload.md#editor-permissions).

## Initial content and migrations

With Node 24 and a disposable local database, follow [Payload setup](Payload.md#local-setup)
and [migrate and seed the shared records](CMSCollections.md#local-seed).
Check that your database uses the [checked-in migrations](../../client/src/cms/migrations/).
If an older migration history already created `pages`, preserve editorial
records and reconcile the schema before applying a conflicting migration.

From `client/`, run `npm run payload:seed:home` if you already exported
`PAYLOAD_DATABASE_URI` and `PAYLOAD_SECRET`. The Home script runs directly
under Node. To load the values from `.env` for just this command, check for
conflicting shell variables and run the equivalent command below.

```bash
NODE_ENV=production node --env-file=.env src/cms/seeds/run-home.ts
```

The Home import creates a draft or adds sections to an existing Home with
no sections. It carries forward published legacy impact content and reuses
existing event records. Review the Home draft and publish it through `/cms`. Re-running the
import preserves existing sections and their draft edits.

Production mode disables schema push. The Home command defaults to standalone
loopback Postgres. For an approved testing import, confirm that the shared
records and migrations are in place and use the [scoped CMS login](Payload.md#hosted-migrations)
with the `--testing` option.

## Verification

Publish Home in a disposable database. Enable both flags locally, edit the
hero and another section, publish, and reload `/`: both changes should appear
without a restart. Check or clear **Show on Home** on a partner and publish.
Verify the listing changes after reload. Edit a linked event and publish to
verify its card updates. Save a newer draft and verify the previously published
copy remains visible, including while signed in as an editor. Publishing
missing/duplicate sections must fail. Anonymous writes, draft reads and
version-history reads must be denied. Turning CMS access Off restores the
static fallback. Record run-specific evidence and screenshots in the PR.

`home-page.test.ts` covers source selection, publication query options, fresh
reads, schema failures and structural validation. `cms-pages.test.ts` covers
editor permissions, links and import guards. The homepage rendering tests
exercise edited copy, destinations and media labels.
