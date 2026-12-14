# Payload CMS

See [CMS content structure](CMSStructure.md) for the agreed page templates,
shared collections, editor organization, and publishing model that guide the
site content migration.
See [CMS collections and seed](CMSCollections.md) for the implemented slugs,
field/relationship map, source inventory, media rules, and create-only seed.

Payload 3 is embedded in the existing Next.js application. It provides a
content dashboard and API backed by the existing UTMIST Supabase project.
See [homepage content](PageContent.md) for the current Home editing workflow
and [the content reader](ContentReader.md) for source selection. Production
continues using static content under the reader policy.

The dashboard groups collections by ownership. **Website** contains Pages,
Media and Site Settings. **Sponsorship** contains Sponsors and partners.
**Events** and **Careers** have their own groups. **Content** holds Projects,
Posts, People and Startups. **Administration** holds CMS users. Each editor
sees the entries covered by their [Misty grants](#editor-permissions).

## Routes

| Route | Purpose |
| --- | --- |
| `/cms` | Payload editor dashboard |
| `/cms-api` | Payload REST API |
| `/cms-api/cms-graphql` | Payload GraphQL endpoint |
| `/cms-graphql-playground` | Payload GraphQL playground |

The recruitment dashboard stays at `/admin`. Website editors sign in with
their existing website account and choose **Edit website** on `/profile` to
open `/cms`. The link appears after they [link Misty on their profile](auth/Misty.md)
and Misty confirms a recognized CMS role.

## Editor permissions

Enable [CMS-Access](#availability-flag-443) for both `/cms` and Misty account
linking on `/profile`. `MISTMatch` alone also enables linking. Provision the website gateway key with
`cms:read` alongside its login scopes. On CMS authentication the website
looks up current roles for the stored Misty UUID in the pinned environment.
An unlinked or inactive person, an unavailable lookup, or the absence of a
recognized role denies editor access. Use the website profile for account
management. The CMS **Log out** control ends the website session and takes
you to the website sign-in page. Reopening `/cms` requires signing in again.

Each CMS content collection has its own role. A role grants access to the
entire collection, including every record in Pages for `website-pages`.
Site Settings is a Payload global with its own role.

| Misty role ID | Payload collection or global |
| --- | --- |
| `engineering-page` | Projects (`projects`) |
| `website-pages` | Pages (`pages`), all page records |
| `careers` | Careers (`careers`) |
| `events` | Events (`events`) |
| `media` | Media (`media`) |
| `partners` | Sponsors and partners (`partners`) |
| `people` | People (`people`) |
| `posts` | Article links (`posts`) |
| `startups` | Startup listings (`startups`) |
| `site-settings` | Site Settings (`site-settings` global) |

These are the IDs the website accepts. Misty's registry starts empty in each
environment. A Misty superuser registers each role against an existing team
with `/cms-assign-team`. The owning team determines which admins can manage grants. The role ID
determines what content the editor can access. For example, registering
`engineering-page` to Engineering lets its directory admins grant access to Projects.

Active Misty superusers can manage registered roles across all teams. Active
directory admins can manage roles owned by teams they currently belong to.
Both use `/cms-access grant` and `/cms-access revoke` with the
member's Discord account and the role ID. The editor links Misty from their
website profile, then opens `/cms`.

Navigation shows collections covered by current grants. Payload enforces the
same scope on draft reads, version history, saves, publishing, and deletes,
including direct API calls. Published public content continues to use anonymous
access. Related collections require their own roles. Revocation or unlinking
affects the next request.

Payload creates an internal account row on the first successful editor request
to support preferences and account IDs. It uses the website user ID as a stable
identity. Existing Payload password accounts and first-user registration are
disabled. Site and recruitment roles follow their existing policies.

## Availability flag (#443)

All routes above, including login, first-user setup, collection/auth APIs,
GraphQL queries and mutations, and the playground, require the server-side
[`CMS-Access` flag](https://vercel.com/utmist-infrastructure/client/flag/CMS-Access).
The owner is UTMIST Infrastructure (`utmist-infrastructure/client`); Angela
Zheng owns the #443 rollout work. Its SDK key is exactly `CMS-Access`, its
description is “Access to the UTMIST CMS controls”, and its boolean variants
are `false` (Off) and `true` (On). The code default is **Off in every environment**.
Offline fixtures default Off and support an explicit local opt-in.

This uses the existing [shared flag architecture](flags.md), rather than a
Payload-specific provider. `requireCmsAccess` and `withCmsAccess` are exported
through `@/shared/lib/server`. The layout, page, metadata, not-found render,
and server-function callback check before invoking Payload. Middleware checks
CMS page POSTs before Next.js dispatches any action, including Payload's built-in
`switchLanguageServerAction`, which does not call our guarded callback. Disabled
POSTs return an uncached JSON 404 even with an existing editor cookie or without
a `Next-Action` header. REST methods
(`GET`, `HEAD`, `POST`, `DELETE`, `PATCH`, `PUT`, `OPTIONS`), GraphQL
(`POST`, `OPTIONS`), and playground (`GET`, `HEAD`) use the same evaluator.
Off returns the [default UTMIST 404 page](NotFound.md) for CMS and playground page requests
and a JSON 404 for API requests, without calling the Payload runtime or database.
An editor's existing session cannot bypass a disabled flag.

Middleware rewrites disabled CMS page GET/HEAD requests to the frontend's
`/cms-unavailable` not-found page, preserving the browser URL. The CMS root
layout and not-found boundary keep their own gates and never import frontend
layouts or components. This keeps the enabled dashboard's native Payload CSS
isolated from frontend global rules. Supabase session refresh and signed
local/Preview flag overrides are preserved by the rewrite.

The route group and API handlers are force-dynamic; API responses set
`Cache-Control: no-store` on both branches. Each subsequent request/action
evaluates the flag again. Only SDK client construction is shared across
requests. Live stream updates affect later evaluations without rebuilding;
propagation depends on the provider connection, rather than a guaranteed
application timeout. Missing definitions/configuration, errors, non-boolean
values, and stale cached definitions deny access. Keep the existing
`VERCEL_FLAGS_DISABLE_DEFINITION_EMBEDDING=1` build setting so embedded
definitions cannot become a fallback.

The flag gates availability. Individual edit permissions come from [current
Misty grants](#editor-permissions). The public reader runs with anonymous access,
including for visitors who are also editors. See the [public read
policy](ContentReader.md#read-and-write-policy).

### Dashboard configuration

Check the target environment's flag value, paused outcome, fallthrough, targeting
rules, and environment reuse before testing. A paused flag still serves its
configured paused outcome; paused does not imply Off. Provider values override
the code's fallback default while evaluation is healthy. Use Off outside deliberate
CMS testing, and record environment-specific verification in the relevant issue
or PR rather than hard-coding a dashboard snapshot here.

Vercel deployments use request-time OIDC with the existing core adapter; no
manual `FLAGS` key or new environment variable is required. `FLAGS_SECRET`
authenticates Explorer discovery/overrides, not provider access. Development
and Preview accept authenticated browser overrides as an explicit testing
opt-in, consistent with the other flags. Production ignores browser overrides
and follows its provider value.

### Isolated preview verification

Use an approved isolated CMS database with synthetic event records and an
isolated flag environment before changing dashboard values. The shared Preview
flag value applies to every Preview using that environment. Clear Explorer
overrides, keep the deployment unchanged, and:

1. Set the effective value Off (including paused outcome if paused). Request
   `/cms`, `/cms/login`, `/cms/create-first-user`, every REST method, GraphQL
   queries/mutations and OPTIONS, and playground GET/HEAD. Expect 404, no CMS
   content, and no Payload/database calls in the runtime logs.
2. Set On; record the time until subsequent requests render the editor login.
   Link a synthetic website account to Misty and grant it the `events` role.
   Sign in as that editor, create a draft event, and read it back. Confirm that
   Payload denies unauthenticated writes.
3. Leave that editor open and set Off. Record propagation time; repeat direct
   API requests with the same session and submit an action from the open editor.
   Also try switching the editor's language to exercise Payload's built-in action.
   Expect unavailable responses and no successful action. Confirm API responses
   remain `no-store`, and compare the deployment ID to prove no redeploy occurred.
4. Check `/`, `/eigenai`, and Supabase sign-in/profile flows throughout.

Local automated tests exercise the gate transitions and real SDK fallback
behavior without credentials. A live isolated Preview timing measurement is
still required; automated tests do not establish provider propagation latency.

For #443, local verification on Node 24.21.0 passed lint, typecheck, the full
test suite and the production build using the locked Linux dependencies. HTTP
checks against that build used a deliberately unreachable synthetic database:
all CMS pages and supported API methods returned 404, including requests with a
synthetic editor cookie; API responses were `no-store`. Public pages rendered
and the existing Supabase-protected paths still redirected signed-out visitors
to `/auth`. This verifies the disabled runtime without a CMS database, while
enabled delegation and collection permissions are covered by automated tests.

Run `npm run test:cms-actions` manually after `npm run build`. It invokes the
real compiled Payload language action with the same synthetic editor cookie
across Off → On → Off: Off must return `404`/`no-store` without setting
`payload-lng`, and On must actually set `payload-lng=fr`. This supplements the
Jest layout mocks so an unguarded built-in action cannot be hidden by them.
The test uses signed local overrides and an unreachable synthetic database;
it does not verify live Vercel propagation or require Development keys.

## Database connection

The hosted CMS uses the existing **UTMIST Website** Supabase project.
Production uses `gqqgsvhzonratwkmjiji`; Preview and Development use its persistent
`testing` branch, `lrbvknlviodxhhuautfi`. Local development can use either that
shared testing database or the standalone Compose database described below.
See [environment setup](Environments.md) for credentials and compute billing.

Payload connects directly through its Postgres adapter, not through the
Supabase browser API. The adapter is fixed to the `payload` schema. The
`utmist_payload` login owns that schema and its tables, has no application
table grants in `public`, `auth`, or `storage`, and has no superuser, role
creation, database creation, or RLS bypass privileges. Supabase's `postgres`
operator can administer the CMS role; the CMS role is not a member of
`postgres`. The schema is not exposed through the Supabase Data API, and
`anon`, `authenticated`, and `service_role` have no schema access.

The connection uses the project's IPv4 session pooler at
`aws-0-us-east-2.pooler.supabase.com:5432`, database `postgres`, and username
`utmist_payload.<project-ref>` for the selected environment. Each Payload process uses at most three
connections, with a ten-second connection timeout and twenty-second idle
timeout. Supabase connections verify the certificate and hostname against
the public Supabase Root 2021 CA bundled in `src/cms/supabase-ca.ts`.
URI SSL options cannot disable this verification. Refresh the bundled CA when
Supabase's trust chain changes or before the certificate expires. See
[Supabase TLS configuration](https://supabase.com/docs/guides/platform/ssl-enforcement).

Vercel Production has its own database URI and signing secret. Preview and
Development share testing credentials, CMS records, and editor accounts;
they do not share Production's database or signing secret. Development values
can be pulled by authorized developers from `utmist-infrastructure/client`.
Use synthetic records and remove only records created by your test.

GitHub CI builds use Preview environment secrets. Production deployments use
Production environment secrets restricted to `main`. CI creates Previews only
for eligible same-repository PRs, excluding forks and Dependabot. See the
[environment guide](Environments.md#ci-guard-and-rollout) for target checks and
the procedure for refreshing deployments after credential changes. The hosted
editor walkthrough and source selection are documented in the
[hosted Preview edit proof](ContentReader.md#end-to-end-verification).

`CMS-Access` remains a separate availability gate. Connecting the database does
not enable the dashboard. In Preview, enabling the flag also opts Home and the redesigned
Academics page into the hosted content reader. Production uses bundled content
for both routes.
Keep Production Off until an intended editor has linked their account and
verified the necessary CMS grants on Preview.

### Hosted migrations

Hosted connections never use Payload's automatic development schema push,
even under `npm run dev`. Schema push is enabled only in standalone development
against a loopback Postgres URI without query parameters. Builds and requests
do not run migrations or create databases.

The checked-in initial migration under `client/src/cms/migrations/` creates
only `payload` objects. The schema and its owning login must already exist.

For Preview, use **Actions → Migrate Preview CMS → Run workflow** from the
default branch and enter the PR number. This uses the existing Preview testing
secrets and requires approval of the current PR commit. Runs share one queue
because all Previews point to the same testing database. The job shows
migration status before and after applying pending migrations.

For a manual run, apply reviewed migrations using the CMS login before deploying
code that needs them. With Node 24, from `client/`, using an ignored,
access-controlled env file containing `PAYLOAD_DATABASE_URI` and `PAYLOAD_SECRET`:

```bash
NODE_ENV=production node --env-file=.env.payload-hosted.local node_modules/payload/bin.js migrate:status
NODE_ENV=production node --env-file=.env.payload-hosted.local node_modules/payload/bin.js migrate
```

That custom env file is not automatically loaded by `npm run dev`. Do not
commit it. Never run `migrate:fresh`, `migrate:reset`, or schema push against
the shared database. For subsequent collection changes, generate a migration
with `npm run payload:migrate:create -- descriptive_name`, review its SQL,
and test it in disposable local Postgres first. Keep migration argument
imports type-only for Node 24's TypeScript runtime.

## Local setup

### Prerequisites

Install and start Docker Desktop. When developing inside WSL, enable Docker
Desktop's WSL integration for the Ubuntu distribution. Node 24 and the other
application prerequisites remain documented in [Setup](../Setup.md).

### Start Postgres

From `client/`, start the database and wait for its health check:

```bash
npm run payload:db:start
```

This starts PostgreSQL 17 on `127.0.0.1:5432` with a persistent Docker volume.
The database, user, and password in `compose.payload.yml` are intentionally
fixed development-only values. They must never be reused for a hosted
environment.

To stop Postgres without deleting its data:

```bash
npm run payload:db:stop
```

### Configure environment variables

Add these server-only values to `client/.env`:

```env
PAYLOAD_SECRET="replace-with-a-random-secret"
PAYLOAD_DATABASE_URI="postgresql://payload:payload_local_dev@127.0.0.1:5432/utmist_payload"
```

Generate `PAYLOAD_SECRET` locally instead of copying the example value:

```bash
openssl rand -base64 32
```

Paste that command's output between the quotes. Payload uses it to sign its
authentication tokens. It is unrelated to the local Postgres password and to
all Supabase keys. Keep it private, do not commit `client/.env`, and use a
different value in every future hosted environment.

`PAYLOAD_DATABASE_URI` can be copied exactly for this local Compose service.
It contains only development credentials. Do not replace it with
`NEXT_PUBLIC_SUPABASE_URL` or a Supabase API key.

### Initialize the migration schema

A fresh database needs the `payload` schema before the first checked-in
migration. From `client/`, create it in the local Compose database as its
owning user:

```bash
docker compose -f compose.payload.yml exec -T payload-postgres \
  psql -v ON_ERROR_STOP=1 -U payload -d utmist_payload -c 'CREATE SCHEMA IF NOT EXISTS payload'
```

### Start Payload

With Postgres healthy and the environment variables saved, start the normal
application with `npm run dev`. CMS access starts Off without provider credentials.
For local testing without Vercel access, set the `CMS-Access` entry in
[`fixtures.ts`](../../client/src/shared/lib/flags/fixtures.ts) to
`{ enabled: true }` and restart the dev server. Keep provider credentials and
Vercel context unset as described in [local flag setup](flags.md#local-flags-without-vercel-access).
Restore the fixture to `false` before committing; deployed environments keep
using their live provider rather than these local values.

For live local evaluation, follow [the flag setup](flags.md#set-up-this-project): link
`client/` to `utmist-infrastructure/client`, pull Development OIDC and the
existing `FLAGS_SECRET`, then enable the Development value for testing or use
the local Toolbar on a frontend page to override `CMS-Access` to On. Clear the
override when finished. A valid signed override can opt in locally even without
provider credentials; an arbitrary cookie cannot.

Once enabled, sign in to the website, link Misty under `/profile`, and open
`http://localhost:3000/cms`. The dashboard shows the granted collections.

Records can be created directly in the dashboard. To load the existing public
content into an empty local database, apply migrations and run
`npm run payload:seed`; the command is create-only and preserves existing
editor changes. See the [seed procedure](CMSCollections.md#local-seed).

## Generated files and commands

Payload owns `src/payload-types.ts` and
`src/app/(payload)/cms/importMap.js`; do not edit them by hand. `npm run build`
refreshes both before the Next.js production build. They can also be refreshed
independently:

```bash
npm run payload:generate-types
npm run payload:generate-importmap
```

Compose credentials are development-only. Hosted environments use the scoped
Supabase login and environment-specific signing secrets described in
[Database connection](#database-connection).
