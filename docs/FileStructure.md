# Repository layout

[`client/`](../client/README.md) contains the entire application. Run npm
commands there. The repository root holds [contributor guidance](../CONTRIBUTING.md),
[workflows and ownership rules](../.github/), [maintenance scripts](../scripts/)
and [documentation](README.md). See [Zones](ZONES.md) for reviewers.

## Application directories

| Under `client/` | What lives there |
| --- | --- |
| [`src/app/(frontend)/`](../client/src/app/(frontend)/) | Website routes, layout, API handlers and frontend 404 |
| [`src/app/(payload)/`](../client/src/app/(payload)/) | Payload layout, dashboard, REST and GraphQL endpoints |
| [`src/features/`](../client/src/features/) | Pages, handlers, components and data owned by public-site, recruitment, careers, events and members |
| [`src/shared/ui/`](../client/src/shared/ui/) | Design system and shared navigation |
| [`src/shared/lib/`](../client/src/shared/lib/) | Auth, Supabase, flags, content readers, validation and storage |
| [`src/middleware.ts`](../client/src/middleware.ts) | Session refresh and CMS request handling |
| [`src/cms/`](../client/src/cms/) | Payload collections, globals, access rules, migrations and seeds |
| [`supabase/migrations/`](../client/supabase/migrations/) | Website database migrations, separate from Payload migrations |
| [`src/assets/`](../client/src/assets/) and [`public/`](../client/public/) | Imported images and JSON, and files served directly by URL |
| [`src/app/globals.css`](../client/src/app/globals.css) and [`src/styles/`](../client/src/styles/) | Frontend tokens and existing stylesheets. Colocate new styles with their owner. |
| [`tests/`](../client/tests/README.md) and [`runtime-tests/`](../client/runtime-tests/) | Jest suites and the separate CMS runtime test |

## The `app/` shell pattern

Route group names in parentheses stay out of URLs. The [root layouts](client/layouts/Layout.md)
keep website styles separate from the CMS. Start with the URL to find a route,
then follow its exports to the implementation.

| URL | Route file | Implementation |
| --- | --- | --- |
| `/` | [`page.tsx`](../client/src/app/(frontend)/page.tsx) | [Home layout selection](../client/src/features/public-site/pages/home.tsx) |
| `/events` | [`events/page.tsx`](../client/src/app/(frontend)/events/page.tsx) | [Events page](../client/src/features/events/pages/events.tsx) |
| `/api/apply` | [`api/apply/route.ts`](../client/src/app/(frontend)/api/apply/route.ts) | [Recruitment handler](../client/src/features/recruitment/api/apply.ts) |
| `/auth/callback` | [`auth/callback/route.ts`](../client/src/app/(frontend)/auth/callback/route.ts) | [Members handler](../client/src/features/members/api/auth-callback.ts) |

Keep new route files thin. Put feature behaviour in `src/features/<zone>/`.
For editor changes, start with [`payload.config.ts`](../client/payload.config.ts)
and the [Payload guide](client/Payload.md). Regenerate `src/payload-types.ts`
and `src/app/(payload)/cms/importMap.js` through the [Payload scripts](client/Payload.md#generated-files-and-commands).

## The four platform barrels

A barrel is the public module that re-exports a set of related functions
and types. Choose the entry point that matches where the code will run.

| Import path | Use for |
| --- | --- |
| [`@/shared/lib`](../client/src/shared/lib/index.ts) | Universal types, validation, content schemas, `cn` |
| [`@/shared/lib/client`](../client/src/shared/lib/client.ts) | Browser Supabase, sign-in helpers, `useUser`, uploads |
| [`@/shared/lib/server`](../client/src/shared/lib/server.ts) | Server Supabase, guards, Misty, flags and content readers |
| [`@/shared/lib/storage`](../client/src/shared/lib/storage.ts) | Server-side Google Drive uploads. This keeps `googleapis` out of unrelated routes. |

## The `shared/ui` barrels

- [`@/shared/ui`](../client/src/shared/ui/index.ts) exports server-safe
  components such as `Button`, `Input`, `Section` and `HeroSection`.
- [`@/shared/ui/client`](../client/src/shared/ui/client.ts) exports interactive
  components such as `Navbar`, `Dropdown`, `SiteFooter` and `ScrollToTop`.

## Import rules

Use `@/` for `client/src/`. Features may use their own modules and shared
barrels. Keep features independent of one another and shared code independent
of features. Neither may import route modules from `app/`.

[ESLint](../client/eslint.config.mjs) checks resolved paths. It enforces shared
barrels in features and app routes, with exceptions for frontend API routes
and Payload routes. Follow the [shared conventions](ZONES.md#shared-conventions)
when choosing where to add code.
