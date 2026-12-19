# Feature flags & beta preferences

The shared contract for server-side flags and member beta preferences. Vercel
Flags supplies live definitions; the Flags SDK adds authenticated Explorer
overrides. Deterministic fixtures support local development without credentials.

Use [local fixtures](#local-flags-without-vercel-access) for offline flag
evaluation. For live flags, see [project setup](#set-up-this-project).
The [beta preference store](#beta-preferences) is still in memory.

## Website redesign

[`Web-Redesign`](https://vercel.com/utmist-infrastructure/client/flag/Web-Redesign)
controls Home, Academics, Careers, Sponsors, public page heroes, the shared navbar,
and the footer. The flag defaults to Off in `catalog.ts` and `fixtures.ts`.
Check the intended environment in `utmist-infrastructure/client` before
changing rollout settings.

- **Off** selects the legacy Home, ML Fundamentals, Careers, and Sponsors pages,
  page heroes, navbar, footer, and scroll-to-top button.
- **On** selects the redesigned Home, [Careers](pages/Careers.md), and Sponsors pages,
  [public heroes](components/PublicSiteHero.md), glass navbar, and themed footer.
  It also shows Foundations to Frontiers at `/ml-fundamentals` and links to
  the preserved [2025 archive](pages/Academics.md).

EigenAI uses its dedicated navigation in either state.
Use **Vercel Toolbar → Flags Explorer → Web-Redesign → On** on a Preview to review
it in one browser without changing the default for other visitors. Refresh after
changing the override; clear it to follow the dashboard again. For credential-free
local development, temporarily set the `Web-Redesign` fixture to `enabled: true`,
restart `npm run dev`, and restore `false` before committing. No new env var is
required. Production ignores browser overrides and fails closed to the old site.

The server helper `isWebRedesignEnabled()` is exported from `@/shared/lib/server`.
The frontend layout and pages share one decision per request. The helper returns
Off if its evaluator rejects. The layout passes the same decision to client
pages through `WebRedesignProvider`. See [Home](pages/Home.md),
[Academics](pages/Academics.md), [Careers](pages/Careers.md), and
[Sponsors](pages/Sponsors.md) for their content sources.

## Recruitment preview

On a protected Preview, enable **MISTMatch** in the Vercel Toolbar and
refresh. In local development use the fixture described below. This single
flag selects the recruitment layout and Supabase data on `/careers`,
`/apply/<department>/<job-name>`, `/applicants`, its detail pages and
`/applicants/positions`. The bare `/apply` route always redirects to Open
Positions on Careers. No URL parameters,
CMS access or site-wide redesign override are needed.

Use a migrated test database and synthetic identities. Candidates edit
their own profiles. Staff need current Misty grants for the
[reviewer workspace](recruitment/ReviewerWorkspace.md). Positions, applications, reviewer detail and export use the test database.
The candidate and reviewer forms never substitute fixture applications.

Production uses the public Careers listings and hides the staff preview.

## MISTMatch availability

`MISTMatch` or `CMS-Access` enables the Misty account card on `/profile` and the GET
and POST handlers on `/api/auth/misty`. With both Off, the card is hidden and the
handlers return 404. Only `CMS-Access` enables the CMS. To test linking, enable either flag for one
Preview browser through Vercel Toolbar and refresh `/profile`. For local
development without Vercel credentials, set the `MISTMatch` fixture to `enabled: true`,
restart the dev server, and restore `false` before committing. Production follows
the dashboard; account linking still requires Supabase sign-in and Misty verification.
[Vercel flag](https://vercel.com/utmist-infrastructure/client/flag/MISTMatch) · [Misty rollout guide](auth/Misty.md)

## CMS availability

`CMS-Access` gates the Payload CMS pages, metadata, server actions, REST API,
GraphQL endpoint and playground through this same evaluator. It defaults Off;
local fixtures can opt in for development. Production follows the dashboard and ignores
browser overrides. See [Payload availability](Payload.md#availability-flag-443)
for local setup, [editor permissions](Payload.md#editor-permissions) and verification steps.

## Local flags without Vercel access

Vercel access is optional for local development. Without provider credentials
or Vercel context, `npm run dev` uses `DEFAULT_FLAGS` in
[`fixtures.ts`](../../client/src/shared/lib/flags/fixtures.ts). The CMS flag is
registered there and defaults Off:

```ts
"CMS-Access": { enabled: false },
```

Set the flag you want to test to `enabled: true` in your local checkout and
restart the dev server. Use `/cms` for Payload after configuring [its database and editor access](Payload.md#local-setup).
Enabling CMS reads also requires a [published Home page](PageContent.md).
Restore the entry to `false` before committing.

Leave `FLAGS`, `VERCEL_OIDC_TOKEN`, `VERCEL`, and `VERCEL_ENV` unset locally to
select fixtures; check both `.env` and any previously pulled `.env.local`.
Clear any Toolbar override when testing fixture values. No `FLAGS_SECRET`,
Vercel account, or new environment variable is required for fixture evaluation.
Vercel deployments use the live provider, and standalone production runs keep
flags Off without provider credentials, regardless of local fixture edits.

## Using the CMS flag

**Do I need to set `FLAGS`? No, not for this Vercel project.** Leave it unset:
Vercel supplies OIDC automatically so the application can read dashboard values.
Keep the existing `FLAGS_SECRET` in Vercel's environment settings; it secures
Toolbar discovery and browser overrides. It does not set the flag's value.
Neither credential changes when you toggle the feature.

### Change what everyone sees on Preview

Use an isolated Preview with synthetic data and a
[published Home document](PageContent.md). The flag affects both editor
availability and public Home reads on Preview. Follow the
[verification steps](Payload.md#isolated-preview-verification).

1. Open [CMS-Access in the Vercel dashboard](https://vercel.com/utmist-infrastructure/client/flag/CMS-Access).
2. Change the **Preview** value: **On** makes CMS entry points available; **Off**
   returns 404. Editor authentication remains required when enabled.
3. Open `/cms` on the isolated Preview deployment linked in the PR's preview
   comment. Clear any Toolbar override and refresh the page.

Dashboard changes take effect on subsequent server evaluations after the SDK
receives the update. No redeploy is needed for a flag toggle. Everyone without
a browser override follows the Preview value.

### Test a different value in your browser

Open the Preview's **Vercel Toolbar → Flags Explorer** and override
`CMS-Access` to **On** or **Off**. The override applies only to that
browser; it does not change the dashboard value for other visitors.

For example, leave Preview **Off** and override **On** in your browser to review
CMS availability while other browsers continue to receive 404. This does not
bypass editor authentication or authorize access to production data. **Clear the override**
when finished to follow the dashboard again.

### If the Toolbar is missing

For **localhost**, follow [Set up this project](#set-up-this-project) and restart
`npm run dev` after linking. The frontend layout mounts `@vercel/toolbar/next`
in development, and `client/next.config.ts` composes its official plugin with
Payload's config. The plugin reads the gitignored `client/.vercel/project.json`
created by `vercel link`. An unlinked checkout can still run with fixture flags,
but has no project-backed Toolbar.

For **Preview**, use the platform's automatic injection:

In Vercel, open **client → Settings → General → Vercel Toolbar** and set
**Pre-Production Deployments** to **On**. Save, then open a newly built Preview.
Vercel supplies the Toolbar automatically; this Preview does not need a React
Toolbar component or browser extension.

The Preview job in [CI](../../.github/workflows/ci.yml) uploads source and builds
it on Vercel. Keep that build on Vercel: the previous `vercel build` in GitHub
Actions followed by `vercel deploy --prebuilt` missed the platform settings that
make Vercel's Next.js adapter inject the Toolbar loader. The deployment setting
could say **On** while the shipped JavaScript contained no loader. Vercel
documents the [build-time system-variable limitation of prebuilt deployments](https://vercel.com/docs/cli/deploy#when-not-to-use---prebuilt).

If a fresh Preview still has no Toolbar, check session visibility settings and
whether the browser blocks `https://vercel.live`. `FLAGS_SECRET` controls flag
discovery and overrides after the Toolbar loads; changing it does not make the
Toolbar appear.

### If Flags Explorer says "Invalid token"

This means the discovery endpoint rejected the Toolbar's authentication proof.
It is separate from the dashboard flag value and provider OIDC authentication.

1. Confirm you opened the latest Preview deployment. Environment-variable
   changes require a new deployment; an existing deployment keeps its old value.
2. Check the Vercel runtime logs for `/.well-known/vercel/flags`. An
   `[flags] Explorer discovery failed:` message identifies known SDK configuration
   errors without logging the secret or request token.
3. `FLAGS_SECRET` must be a base64url-encoded **32-byte encryption key**, as
   described in the [Explorer reference](https://vercel.com/docs/flags/flags-explorer/reference).
   A `vf_server_...` provider key belongs in `FLAGS`, not `FLAGS_SECRET`.
4. Check the secret's Preview scope and any branch overrides. The application
   and Toolbar must use the same value. Preserve valid existing secrets; if a
   value needs repair, update only the affected environment and redeploy.
5. Open the new deployment and clear any previous browser override. Changing
   the secret invalidates cookies encrypted with its previous value.

Never paste secrets or Toolbar authorization tokens into logs, issues, or docs.

### Use live flags locally

Follow the commands under [Set up this project](#set-up-this-project) to link
`client/`, pull Development credentials into `.env.local`, and start the dev
server. Then use the dashboard's **Development** value for local testing.
No manual `FLAGS` key is needed. Without Vercel context or provider credentials,
local development uses fixtures, which keep CMS access off.

The local Toolbar appears on frontend pages, including `/eigenai`. Sign in to
Vercel with access to `utmist-infrastructure/client`, then open **Flags Explorer**
and override `CMS-Access` to **On**. Then open `/cms` to exercise its
availability gate with the configured database. A Development pull can point
to [shared testing](Environments.md) even when running on localhost. Clear
the override to resume the dashboard's Development value. Overrides require
the existing Development `FLAGS_SECRET` pulled into `.env.local`.

Application Toolbar injection is limited to `npm run dev` and is also disabled
when `VERCEL_ENV=production`. Preview uses Vercel's automatic injection without
a second Toolbar component, and `npm run build && npm start` does not inject the
local Toolbar. Production evaluation ignores browser overrides.

The Toolbar prompts for Vercel sign-in in a fresh browser:

![Local EigenAI page with the Vercel Toolbar sign-in menu](../images/vercel-toolbar-local.png)

### Launch to Production

Production follows the **Production** dashboard value. `server.ts` evaluates the
provider directly in production, ignoring browser overrides even when they are
validly signed. Turning `CMS-Access` Off returns 404 for CMS entry points;
turning it On permits the editor authentication flow. Provider failures default
Off. Keep production CMS access Off while hosted acceptance is unfinished;
follow [Payload availability](Payload.md#availability-flag-443).

## Where it lives

```
client/src/shared/lib/flags/
  types.ts       # contracts + result types (client-safe; no provider/server imports)
  catalog.ts     # SDK-free flag metadata; the one provider/discovery registry
  fixtures.ts    # deterministic in-memory flag adapter + beta-preference store
  server.ts      # public evaluator, production override exclusion, authenticated discovery
  provider.ts    # OIDC / SDK-key selection + provider/fixture failure-off wrapper
  vercel.ts      # core client adapter retaining provider freshness metrics
  definitions.ts # internal flags/next declarations + discovery metadata
```

Exported through the platform barrels (never deep-import these files):

| Import from           | What                                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@/shared/lib`        | client-safe **types** (`Cohort`, `EvaluationContext`, `FlagEvaluator`, `FeatureFlags`, `FlagAdapter`, `BetaPreferenceStore`, `SetPreferenceResult`, `contextFromProfile`) |
| `@/shared/lib/server` | the **evaluator** (`evaluateFlag`, `getBetaPreference`, `setBetaPreference`) and `getFlagsDiscovery`                                                                      |

`flags/server.ts` is server-only. Browser components import only the types/results
from `@/shared/lib` and receive evaluated booleans as props — they never import the
evaluator or the provider.

## The contract

### Flags are boolean

`evaluateFlag(name, ctx?, request?)` returns `Promise<boolean>`. Middleware may
pass a `NextRequest` as the third argument; other callers use the implicit
App Router request context. There are no variant or
multivalue flags. Evaluation defaults **off** (per #286):

- an unknown flag name → `false`;
- a missing / failed configuration → `false`;
- an adapter that throws → `false` (the provider wrapper catches it);
- a stale provider read (cached definitions served while the provider is
  disconnected) → `false` (enforced by the Vercel adapter);
- a missing context is treated as an unknown (`public`) user, so member-only
  flags stay off.

Authenticated Explorer overrides are an explicit opt-in for the current browser
in development/preview, including when no provider key is configured. Provider
failures themselves never enable a flag. Production uses the provider value and
ignores Explorer overrides. Non-boolean overrides stay off.

### Cohorts and unknown users

`Cohort` is `public | member | exec | internal` (ascending privilege). An
`EvaluationContext` is built from the current user, or left anonymous:

```ts
import { contextFromProfile } from "@/shared/lib";

const ctx = contextFromProfile(profile); // profile: UserProfile | null
```

Unknown / signed-out users resolve to `public` and never qualify for member-only
targeting. Real cohort resolution (exec/internal) lands with
[#289](https://github.com/UTMIST/UTMIST/issues/289); until then a signed-in user
is always `member`. Client profile fields cannot assign staff cohorts.

### Beta preferences

Reads are a plain `boolean | null` (`true` opted in, `false` opted out, `null`
no stored preference / unknown user). The one intentionally non-boolean type is
the **write** result, because a bare boolean cannot distinguish "set to `false`"
from "the change was refused":

```ts
type SetPreferenceResult =
  | { ok: true; optedIn: boolean }
  | { ok: false; reason: "denied" | "unauthenticated" };
```

`denied` is how a user editing _someone else's_ preference is rejected;
`unauthenticated` is a write with no actor. Client-facing UI states (loading,
request failure, signed-out) belong to the opt-in interface
([#290](https://github.com/UTMIST/UTMIST/issues/290)), derived from calling these
methods plus auth state — they are deliberately not part of this contract.

## Server → client usage

Evaluate on the server, pass plain booleans to client components as props. The
consumer selects between existing and new implementations inside its feature
module (no separate directory tree per flag); pages live under the `(frontend)`
route group.

```tsx
// Example server component inside a feature's pages directory
import { evaluateFlag, requireUser } from "@/shared/lib/server";
import { contextFromProfile } from "@/shared/lib";

export default async function Page() {
  const profile = await requireUser();
  const showRedesign = await evaluateFlag(
    "someFeature",
    contextFromProfile(profile),
  );
  return <FeatureClient showRedesign={showRedesign} />; // client gets a boolean
}
```

## Provider and Explorer configuration

### Authentication and overrides are separate

On Vercel, the provider uses the deployment's **automatic OIDC identity**. A
manual `FLAGS` key is not required. Locally, `vercel env pull` supplies the linked
project's Development OIDC credentials. `FLAGS_SECRET` protects Flags Explorer
discovery and browser overrides; it does not authenticate provider reads.

This follows the current [Vercel Flags quickstart](https://vercel.com/docs/flags/vercel-flags/quickstart)
and the official [Flags SDK skill](https://github.com/vercel/flags/tree/main/skills/flags-sdk).

| Variable                                      | Purpose                                                                                                                                                                                                                       |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vercel OIDC                                   | Default provider authentication. Supplied at request time on Vercel; `vercel env pull` supplies `VERCEL_OIDC_TOKEN` locally. Let Vercel manage this credential.                                                               |
| `FLAGS`                                       | Optional manual SDK key (`vf_server_...`) or `flags:` connection string, for example outside Vercel or when reading another project's flags. An explicit key takes precedence over OIDC and selects its own flag environment. |
| `FLAGS_SECRET`                                | Independent 32-byte base64url encryption key for Explorer discovery and overrides. Never pass this to `createClient`.                                                                                                         |
| `VERCEL_FLAGS_DISABLE_DEFINITION_EMBEDDING=1` | Prevent build-time definitions from being bundled as a fallback.                                                                                                                                                              |

Keep credentials server-only. `client/env.example` documents local configuration.
The retired `FLAGS_KEY_DEV` / `FLAGS_KEY_PREVIEW` variables are not read.

### Set up this project

The project is **`utmist-infrastructure/client`**. The `flags` package, server
declaration, discovery endpoint and CMS consumers are already installed.
Vercel provides the Toolbar on protected preview deployments; use its Flags
Explorer to inspect and override this flag.

For live local evaluation, run from `client/`:

```bash
vercel link --project client --scope utmist-infrastructure
vercel project inspect --scope utmist-infrastructure
vercel env pull .env.local --environment development --scope utmist-infrastructure
npm run dev
```

Verify the linked project before pulling. The gitignored `.env.local` contains
Development OIDC credentials and the Development `FLAGS_SECRET`. Do not copy
OIDC tokens into GitHub secrets or commit the file. Re-pull if local credentials
cannot be refreshed. Offline development can omit the pull and use fixtures.

On Preview, no manual provider credentials are needed. Preserve the existing
Preview `FLAGS_SECRET` in Vercel's environment settings. Flags Explorer setup
creates separate secrets per environment; do not rotate them during routine
setup. Redeploy after changing environment variables or authentication code.

The CI build does not need flag credentials: CMS access and discovery evaluate
at request time. The deployed function receives its identity and environment
settings from Vercel. All CI builds disable definition embedding. A build-step
environment variable does not configure the deployed function's runtime.

### CMS flag definition and example

Read the existing flag instead of creating a duplicate:

```bash
vercel flags inspect CMS-Access --project client --scope utmist-infrastructure
```

`catalog.ts` holds the metadata that mirrors the dashboard. `definitions.ts`
builds SDK declarations from that catalog, and `vercel.ts` uses its own-property
keys as the provider allowlist. Register a new live flag once in the catalog;
there is no separate `DECLARED_FLAGS` list to update.

| Field | Value |
| --- | --- |
| Key | `CMS-Access` |
| Kind | Boolean |
| Description | Access to the UTMIST CMS controls |
| Variants | `false` (Off), `true` (On) |
| Default | `false` |

See [Using the CMS flag](#using-the-cms-flag) for dashboard toggles,
browser overrides, local testing, and Production rollout.

### Evaluation path

`evaluateFlag` in `server.ts` first checks `VERCEL_ENV === "production"` and
calls `evaluateProviderFlag` directly. This branch must remain outside the
Explorer SDK path: browser overrides bypass a flag's `decide` function. The
production dashboard controls the result, while cookies and `FLAGS_SECRET`
cannot override it.

Outside production, when `FLAGS_SECRET` is present, declared flags run through `flags/next`.
`definitions.ts` declares catalog flags with `defaultValue: false`; each
`decide` calls `evaluateProviderFlag` with the evaluation context. Before invoking
the declaration, `server.ts` validates the request's `vercel-flag-overrides`
cookie with the SDK's `decryptOverrides` helper on every evaluation. This is
necessary because `flags@4.3.1` caches its last decrypted cookie across requests
without rechecking expiry. Invalid or expired cookies bypass that cache: the
wrapper evaluates the provider and reports the resulting value with the SDK's
`reportValue`. This includes cookies that were accepted before they expired.

Valid development/preview overrides affect only that request/browser. The SDK
memoizes flag evaluation per request, never globally across visitors. Without
an Explorer secret, evaluation calls the provider wrapper directly and ignores
override cookies.

When middleware supplies an explicit request, both override expiry validation
and the SDK's `definition.run` read that request's cookies instead of
`next/headers`. The CMS 404 rewrite uses this same path, so a valid local/Preview
override can enable CMS access without changing how production flags are read.

`provider.ts` selects the live adapter when `FLAGS`, `VERCEL_OIDC_TOKEN`,
`VERCEL=1`, or `VERCEL_ENV` is present. An explicit nonempty `FLAGS` key is passed
to the client; otherwise the SDK resolves OIDC during evaluation. A Vercel
deployment must select the live adapter even when the token exists only in
request context, not in `process.env`.

Client construction is shared per server instance. Do not call `initialize()`
or cache an initialization promise at module scope: OIDC may be unavailable
until a request arrives. Authentication/provider failures return `false` and
never switch to fixtures. Transient evaluation failures can recover on later
requests; an invalid explicit key that prevents construction fails off for that
instance. With neither Vercel context nor credentials, local/test runs use
fixtures and standalone `NODE_ENV=production` builds stay off. `FLAGS_SECRET`
alone never selects the live provider.

`vercel.ts` keeps the official `@vercel/flags-core` client because the value-only
`@flags-sdk/vercel` adapter does not expose the freshness metrics required here.
A successful boolean `true` enables the flag only when the read is not `STALE`.
The SDK can serve cached definitions after disconnecting, so a default value
and exception handler alone are insufficient. Definition embedding is disabled
separately; it does not disable the runtime cache.

The beta-preference store in `server.ts` remains a fixture pending
[#289](https://github.com/UTMIST/UTMIST/issues/289). That task replaces it with
Supabase-backed storage and row-level authorization without changing consumers.

### Flags Explorer discovery

`client/src/app/(frontend)/.well-known/vercel/flags/route.ts` re-exports
`getFlagsDiscovery` through `@/shared/lib/server` and is force-dynamic. It uses
`createFlagsDiscoveryEndpoint` and `getProviderData` from `flags/next`. A valid
access proof made with `FLAGS_SECRET` returns flag metadata with `no-store`;
missing/invalid proofs or missing/malformed secrets return `401`. Discovery does
not contact the flag provider, expose credentials, or require a site login.

In the Vercel Preview Toolbar, open Flags Explorer and override
`CMS-Access` for your browser. Clear the override to resume dashboard
values. A production override cannot enable or disable CMS access. Do not import
the internal SDK declarations in feature code; that would bypass the production
override exclusion.

### Retired EigenAI rollout

The completed EigenAI rollout no longer uses a flag. `/eigenai` always serves
its launched page and metadata, and the main-site navbar always includes its
link. `Eigen-AI-Redesign` is absent from the application catalog, fixtures, and
Flags Explorer discovery. Old override cookies cannot reintroduce it.
See [EigenAI](pages/EigenAI.md) for the page entry point and retained components.

Before archiving any remote flag, check whether older deployments that are
still serving traffic depend on it.

### Troubleshooting

| Symptom                                                   | Check                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Isolated Preview returns CMS 404 while its flag is On | Clear browser overrides, verify the deployment is linked to `utmist-infrastructure/client`, and check for authentication/provider errors. A missing `FLAGS` variable is normal with OIDC.                                                                                                                   |
| Local page ignores dashboard changes                      | Without pulled OIDC credentials or an explicit SDK key, local development uses fixtures. Pull Development credentials and restart the dev server.                                                                                                                                                           |
| An SDK key reads unexpected values                        | Explicit `FLAGS` overrides OIDC; its project and flag environment determine which configuration is read.                                                                                                                                                                                                    |
| Toolbar itself is missing                                 | Enable Pre-Production Toolbar, use a fresh Preview built on Vercel, and check browser/session blocking. See [If the Toolbar is missing](#if-the-toolbar-is-missing).                                                                                                                                        |
| Toolbar cannot discover flags or apply overrides          | Check that `FLAGS_SECRET` is configured for that deployment's environment and discovery is accessible. Do not replace it with an SDK key.                                                                                                                                                                   |
| Production stays off while its dashboard flag is On       | Check deployment identity, the environment for any explicit `FLAGS` key and provider freshness or authentication. Production ignores browser overrides. |

Keep the OIDC tests when changing provider selection. A deployment with
Vercel identity can evaluate flags without a manual `FLAGS` key. All feature
code should call the shared evaluator in `@/shared/lib/server`.

Retire a flag and its obsolete implementation after rollout, per
[#292](https://github.com/UTMIST/UTMIST/issues/292)'s ownership/retirement policy.

> **Fixtures must not become the production source.** They are wired only in
> `flags/provider.ts` (flags) and `flags/server.ts` (beta preferences). Feature code imports the
> evaluator from `@/shared/lib/server`, never `flags/fixtures` directly.

## Tests

- [`tests/unit/flags/flags-server.test.ts`](../../client/tests/unit/flags/flags-server.test.ts)
  — default-off, unknown-user, and failure-off flag evaluation.
- [`tests/unit/flags/beta-preferences.test.ts`](../../client/tests/unit/flags/beta-preferences.test.ts)
  — preference reads (`boolean | null`) and typed write results, including the
  `denied` and `unauthenticated` cases.
- [`tests/unit/flags/vercel-adapter.test.ts`](../../client/tests/unit/flags/vercel-adapter.test.ts)
  — the Vercel adapter's name→flag mapping (unknown → `undefined`) and
  failure-off for errors and stale reads, including a warmed enabled definition
  going off after a disconnect and back on after reconnect, with
  `@vercel/flags-core` mocked so no key/network is touched.
- [`tests/unit/flags/flags-env-selection.test.ts`](../../client/tests/unit/flags/flags-env-selection.test.ts)
  — which adapter `evaluateFlag` binds per environment (OIDC on Vercel or with
  pulled credentials, optional `FLAGS`, production provider evaluation, offline → fixtures),
  plus request-only OIDC, explicit-key precedence, ignored retired
  `FLAGS_KEY_DEV` / `FLAGS_KEY_PREVIEW` names, an adapter that
  is built once and reads the key once, and a failed adapter build keeps every
  flag off for the instance lifetime.
- [`tests/unit/flags/vercel-adapter-sdk.test.ts`](../../client/tests/unit/flags/vercel-adapter-sdk.test.ts)
  — the Vercel adapter against the **real** `@vercel/flags-core`, offline: a
  local datafile and a stub `fetch` are injected, so no key or network is used.
  Checks the assumptions the mocked test makes (the real `FLAG_NOT_FOUND` shape,
  runtime reads without a live stream tagged `STALE`, environment `reuse`,
  non-boolean variants) so an SDK bump that breaks failure-off fails here.

These double as the runnable "examples can be built without the provider" proof.
Import the flags modules directly (not the `@/shared/lib/server` barrel, which
transitively pulls in `@supabase/ssr` and `googleapis` that Jest cannot parse —
see [`tests/unit/auth-guards.test.ts`](../../client/tests/unit/auth-guards.test.ts)).
`jest.setup.js` clears Vercel context, OIDC, `FLAGS` and `FLAGS_SECRET` so local
credentials cannot change fixture tests. `tests/integration/flags-explorer.test.ts` exercises the
real Flags SDK cryptography, discovery and request-scoped overrides alongside
the real core client. It uses synthetic credentials, a local datafile and stub
transport, covering real OIDC-authenticated stream evaluation, credential
separation, invalid/expired proofs and cookies,
expiry across requests after an override was accepted (on, off and keyless),
production provider On/Off with opposite signed overrides ignored,
unknown/non-boolean overrides, and stale provider reads.
The core SDK contract tests also remain in place for outage fallback semantics.
