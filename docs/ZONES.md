# Zones

This repo is organized into ownership **zones**. Zones are divided by duty, not
headcount — there are no leads, every owner is a dev, and one person may own
multiple zones. This doc is the source of truth for each zone's mission,
paths, and owner. What owning a zone means day to day — review, triage,
keeping its docs honest — is in
[ONBOARDING.md](ONBOARDING.md#zones-what-youre-responsible-for).

Zones classify **code**, and therefore pull requests: a PR's zone is worked out
from the files it changes. Issues are classified by [area](AREAS.md) instead —
what kind of work they need — because when an issue is filed, which code it will
touch is often the open question. The two lists are independent, and an issue
never carries a zone label.

## Foundational zones

Foundational zones are cross-cutting — changes here affect every feature.

### Design system

**Mission:** Owns the component library, design tokens, and Tailwind/theme
configuration. Maintains the navbar/footer layout shell and reusable
primitives (cards, sliders, carousel) that every feature builds on.

**Paths:**
- `client/src/shared/ui/`
- `client/src/app/(frontend)/layout.tsx`
- `client/src/app/globals.css`
- `client/src/app/(frontend)/not-found.tsx`
- `client/src/app/(frontend)/dev/`
- `client/src/styles/navbar.css`
- `client/src/styles/footer.css`
- `client/src/styles/dropdown.css`
- `client/src/styles/gradients.css`

**Owner:** Jenny Bian (@pusheen5000000)

### Platform

**Mission:** Owns the Supabase clients, auth and middleware, the user
model/roles, and storage/Google Drive integration. This is the layer that
connects the front end to live club data.

**Paths:**
- `client/src/shared/lib/`
- `client/src/middleware.ts`
- `client/src/cms/`
- `client/src/app/(payload)/`
- `client/payload.config.ts`
- `client/src/payload-types.ts` (generated)

**Owner:** Michelle Liu (@michelle-yl)

### DevEx / CI-CD

**Mission:** Owns workflows, CODEOWNERS, labelers, lint/typecheck/test
config, boundary rules, deployment, and contributor docs. Keeps the repo
buildable and the contributor path clear.

**Paths:**
- `.github/`
- `docs/`
- `client/eslint.config.mjs`
- `client/tsconfig.json`
- `client/jest.config.js`
- `client/jest.setup.js`
- `client/next.config.ts`
- `client/package.json`
- `client/package-lock.json`

**Owner:** Guneev Pannu (@Guneevp)

## Feature zones

Each feature zone is a `features/<zone>/` module plus its routes. No
monolithic admin zone exists — each feature owns its own admin/management
screens.

### Public site

**Mission:** Owns the homepage, departments, projects, sponsors page, blog,
startups, and program pages. Deliberately broad — mostly low-coupling
static/marketing surfaces — and the first target for auto-updating content.

**Paths:**
- `client/src/features/public-site/`
- `client/src/assets/`
- `client/src/app/(frontend)/page.tsx`
- `client/src/app/(frontend)/departments/`
- `client/src/app/(frontend)/projects/`
- `client/src/app/(frontend)/sponsors/`
- `client/src/app/(frontend)/blog/`
- `client/src/app/(frontend)/startups/`
- `client/src/app/(frontend)/ai2/`
- `client/src/app/(frontend)/eigenai/`
- `client/src/app/(frontend)/ml-fundamentals/`
- `client/src/app/(frontend)/api/umami/`
- `client/src/styles/` (all stylesheets not claimed file-level by another
  zone below)

**Owner:** Angela Zheng (@angelayzheng)

### Recruitment

**Mission:** Owns the applicant portal — application intake, review, and
interview scheduling — including its own admin screens.

**Paths:**
- `client/src/features/recruitment/`
- `client/src/app/(frontend)/apply/`
- `client/src/app/(frontend)/applicants/`
- `client/src/app/(frontend)/admin/`
- `client/src/app/(frontend)/api/applications/`
- `client/src/app/(frontend)/api/apply/`
- `client/src/app/(frontend)/api/drive_upload/`

**Owner:** Angela Zheng (@angelayzheng)

### Careers

**Mission:** Owns the careers page and application links for UTMIST's
internal roles.

**Paths:**
- `client/src/features/careers/`
- `client/src/assets/careers.json`
- `client/src/app/(frontend)/careers/`
- `client/src/styles/careers.css`

**Owner:** Jenny Bian (@pusheen5000000)

### Events

**Mission:** Owns event pages, registration, and post-event content,
including event management screens.

**Paths:**
- `client/src/features/events/`
- `client/src/app/(frontend)/events/`
- `client/src/styles/events.css`

**Owner:** Angela Zheng (@angelayzheng)

### Members

**Mission:** Owns auth flows, profile, dashboard, and leaderboard. Future
home of the compute-platform UI.

**Paths:**
- `client/src/features/members/`
- `client/src/app/(frontend)/auth/`
- `client/src/app/(frontend)/profile/`
- `client/src/app/(frontend)/dashboard/`
- `client/src/app/(frontend)/api/auth/`

**Owner:** Michelle Liu (@michelle-yl)

## Shared conventions

### Import rules

- `features/*` may import from `shared/*`, never from another feature.
- `shared/*` never imports from `features/*`.
- Nothing under `features/*` or `shared/*` imports from `app/` — route
  shells re-export feature pages, never the reverse.
- Features use the [shared entry points](FileStructure.md#the-four-platform-barrels)
  `@/shared/ui`, `@/shared/ui/client`, `@/shared/lib`, `@/shared/lib/client`,
  `@/shared/lib/server` and `@/shared/lib/storage`. This keeps server
  dependencies out of browser bundles and isolates Google Drive imports.
- These rules are enforced by ESLint on *resolved* import paths, so
  relative imports (`../recruitment/...`) and `@/` aliases are policed
  identically, and a new `features/<zone>/` directory is picked up
  automatically. Violations fail CI.
- `client/src/styles/` is a flat, cross-zone stylesheet directory rather than
  a `shared/*` module, so it's split file-level across zones instead of
  living under one owner — see the Design system, Careers, Events, and
  Public site path lists above. New stylesheets should be colocated with
  their owning zone going forward instead of added to this shared folder.

### How work flows

An issue is filed with the **Area** dropdown set on the task template, and a
workflow applies the matching `area: <name>` label — what kind of work this is.
It carries no zone.

The zone arrives with the code. When a PR is opened, path-based labeling applies
a `zone: <name>` label for every zone whose paths it touches, and CODEOWNERS
requests review from those zones' owners. A PR may legitimately touch more than
one zone; an issue is never pre-assigned to any.

## Keeping the zone list in sync

The zone list is hand-maintained in several files (`.github/labeler.yml`,
`.github/CODEOWNERS`, this doc, and the ESLint boundary config). CI runs
`node scripts/check-taxonomy.mjs` (the **Taxonomy consistency** workflow) to
cross-check them, with the `zone: <name>` labels in `.github/labeler.yml`
as the canonical list. That script also checks the separate
[area list](AREAS.md), and checks the two taxonomies have not leaked into each
other's files. If you add, rename, or remove a zone, update every file and run
the script locally before pushing.
