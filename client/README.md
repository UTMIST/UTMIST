# UTMIST application

The website runs as one Next.js 16 App Router application with React 19,
TypeScript and Tailwind CSS 4. It uses Supabase for website accounts and
storage, Payload for content management and Vercel for deployment.

[Local setup](../docs/Setup.md) · [File structure](../docs/FileStructure.md) ·
[Run tests](tests/README.md) · [Documentation index](../docs/README.md)

## Request flow

1. [Middleware](src/middleware.ts) refreshes the Supabase session and handles
   access to protected paths and disabled CMS pages.
2. The [frontend routes](src/app/(frontend)/) serve public pages, member
   profiles and recruitment. Most page and API files re-export a page or
   handler from [its feature](src/features/). Start there to change behaviour.
3. [Shared UI](src/shared/ui/) and [platform code](src/shared/lib/) expose
   [public entry points](../docs/FileStructure.md#the-four-platform-barrels)
   for reuse across features.
4. The [Payload routes](src/app/(payload)/) mount the editor and its APIs
   under a [separate root layout](../docs/client/layouts/Layout.md).

## Authentication

Members sign in at `/auth` with email and password. The
[browser helper](src/shared/lib/auth/client.ts) calls Supabase and posts the
session to `/api/auth/set-cookie`. The [callback](src/features/members/api/auth-callback.ts)
exchanges confirmation and recovery codes for a session. The `user` table
stores the corresponding website profile and its `admin` flag.

### Two layers of protection

[Session middleware](src/shared/lib/supabase/middleware.ts) redirects signed-out
visitors to `/auth` for paths starting with `/dashboard`, `/api`, `/admin` or
`/applicants`. The exception is `/api/auth/misty`, which checks its own session
and returns JSON. Middleware does not distinguish members from admins.

Use the [server guards](src/shared/lib/auth/guards.ts) from `@/shared/lib/server`
where the data is read.

| Access needed | Server component | Route handler |
| --- | --- | --- |
| Website profile | `requireUser()` | `getCurrentUser()` |
| Website admin | `requireAdmin()` | `getAdminUser()` |

The component guards redirect to `/auth` on failure. The handler helpers
return `null`, which the handler must handle before returning any data.

**Every surface exposing applicant data requires `requireAdmin()` in a server
component or `getAdminUser()` in a route handler.** Cover both signed-out and
non-admin requests in tests. A feature flag, Misty link or dynamic rendering
marker cannot establish admin access. See the [auth guide](../docs/client/auth/Architecture.md).

## Server-side logic

The [frontend API](src/app/(frontend)/api/) runs in the same Next.js process.

| Route | Implementation |
| --- | --- |
| `POST /api/auth/set-cookie`, `POST /api/auth/signout` | [Establish](src/features/members/api/set-cookie.ts) or [clear](src/features/members/api/signout.ts) a session |
| `GET`, `POST /api/auth/misty` | [Check membership, link or unlink a Misty account](../docs/client/auth/Misty.md) |
| `POST /api/apply` | [Validate application fields](src/features/recruitment/api/apply.ts). A successful response does not persist the submission. |
| `GET /api/applications` | [Filter and paginate sample records](src/features/recruitment/api/applications.ts) for admins |
| `POST /api/drive_upload` | [Upload a signed-in user's résumé to Google Drive](src/features/recruitment/api/drive-upload.ts) |
| `GET /api/umami/overview` | [Analytics for the admin dashboard](../docs/client/pages/Admin.md) |

The [candidate flow](../docs/client/recruitment/CandidateApplication.md) and
[reviewer workspace](../docs/client/recruitment/ReviewerWorkspace.md) document
which interactions use fixtures.

## Payload CMS

The server-side `CMS-Access` flag gates `/cms`, `/cms-api`, GraphQL and
editor actions. Editors sign in with their website account, link Misty on
`/profile` and need [current grants](../docs/client/Payload.md#editor-permissions)
for the collections they edit. Payload uses its own Postgres schema.

With `CMS-Access` enabled, standalone local development and Vercel Preview read
the published `home` document from Pages. Production uses bundled content.
`Web-Redesign` selects the layout independently. See the [Home field map](../docs/client/PageContent.md)
and [content reader policy](../docs/client/ContentReader.md).

## Deployment

[CI](../.github/workflows/ci.yml) checks PRs targeting `main`, merge groups and
pushes to `main`. It runs lint, typecheck, Jest and the database target checks
before building. `npm run build` regenerates the Payload import map and types
before `next build`.

- **Preview** builds on Vercel for same-repository PRs after CI passes,
  excluding Dependabot. The remote build enables [Toolbar injection](../docs/client/flags.md#if-the-toolbar-is-missing).
- **Merge groups** validate the queued commit without deploying. See
  [merge queue setup](../CONTRIBUTING.md#merge-queue-on-main).
- **Production** deploys after a successful build on a push to `main`.

Preview and Development share the Supabase `testing` branch. Production uses
separate credentials. Document new variables in [`env.example`](env.example)
and configure GitHub Actions secrets and Vercel project settings for the
[appropriate targets](../docs/client/Environments.md). Allow the matching
origins in Supabase Auth redirect settings. Apply reviewed [Payload migrations](../docs/client/Payload.md#hosted-migrations)
before deploying code that depends on schema changes.
