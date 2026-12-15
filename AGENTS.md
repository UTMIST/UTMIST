# Agent contract

This file is the compressed contract of this codebase's invariants, written
for coding agents. Humans should start with
[docs/ONBOARDING.md](docs/ONBOARDING.md) and
[CONTRIBUTING.md](CONTRIBUTING.md); everything here is stated fully in the
doc each line links to.

## Repo shape

- The whole site is one Next.js 16 app (App Router, React 19, Tailwind 4,
  Supabase) in `client/`. There is no separate backend: server logic lives
  in route handlers under `client/src/app/(frontend)/api/` and Payload is
  mounted under `client/src/app/(payload)/`.
  ([client/README.md](client/README.md))
- Node is pinned to **24** (`client/.nvmrc`, `client/.tool-versions`).
  Older versions fail with misleading errors. ([docs/Setup.md](docs/Setup.md))

## Commands

Run from `client/`:

```bash
npm run dev          # local server at http://localhost:3000
npm run lint && npm run typecheck && npm test   # the three CI gates
npm run lint:fix     # apply auto-fixable lint findings
```

All three checks must pass before a push. CI additionally runs `next build`;
a missing env var or a prerender error fails there even when the three local
checks pass. ([CONTRIBUTING.md](CONTRIBUTING.md#before-you-push))

Required checks on `main` must also run on `merge_group` events and check out
the event's ref so they test the queued changes. Queue enforcement is a
separate GitHub setting; follow the
[rollout guide](CONTRIBUTING.md#merge-queue-on-main) before enabling it.

## Import boundaries (ESLint-enforced, fail CI)

([docs/ZONES.md](docs/ZONES.md#shared-conventions))

- `features/*` may import from `shared/*`, never from another feature.
- `shared/*` never imports from `features/*`.
- Nothing under `features/*` or `shared/*` imports from `app/`. Route
  shells re-export feature pages, never the reverse.
- Go through the [shared barrels](docs/FileStructure.md#the-four-platform-barrels)
  `@/shared/ui`, `@/shared/ui/client`, `@/shared/lib`, `@/shared/lib/client`,
  `@/shared/lib/server` and `@/shared/lib/storage`. No deep imports into shared
  internals. Separate entry points keep server-only code out of browser bundles.
- Import from `@/` (maps to `client/src/`), not long relative chains.

## Access control

Any surface exposing applicant data (names, emails, phone numbers,
addresses, resumes, essay answers) must sit behind `requireAdmin()` in a
server component or `getAdminUser()` in a route handler. Middleware and
`USER_PATHS` only gate signed-out visitors; they cannot tell an admin from a
member. ([client/README.md](client/README.md#two-layers-of-protection))

## Environment variables

A new env var must land in three places: documented in
[`client/env.example`](client/env.example), added to GitHub Actions secrets,
and added to the Vercel project settings. `.env` is gitignored; never commit
it. ([client/README.md](client/README.md#deployment))

## Code conventions

([CONTRIBUTING.md](CONTRIBUTING.md#code-conventions))

- TypeScript throughout, `strict` on, avoid `any`.
- Tailwind for styling; reuse existing tokens and gradient utilities rather
  than adding one-off colors.
- New behaviour gets tests; [docs/client/Testing.md](docs/client/Testing.md)
  has a template and cookbooks (mocking Supabase, `next/navigation`, async
  server components).
- Do not add tests for static content or visual styling. Tests must protect
  behaviour; content and presentation changes should not require test updates.
- A new page or component gets a matching note under
  [docs/client/](docs/client/). If a change makes an existing doc wrong,
  fix the doc in the same PR.
- Keep setup docs and code comments focused on current behavior, rationale,
  and repeatable instructions. Put rollout history, dated test results, and
  one-off verification logs in the related issue or PR.

## Taxonomy files

The zone and area lists are hand-maintained across several files
(`.github/labeler.yml`, `.github/CODEOWNERS`, `.github/workflows/`,
`docs/ZONES.md`, `docs/AREAS.md`, `.github/ISSUE_TEMPLATE/task.yml`, the
ESLint boundary config). If you touch any of them, run
`node scripts/check-taxonomy.mjs` before pushing; the Taxonomy consistency
workflow fails CI on drift. ([docs/ZONES.md](docs/ZONES.md#keeping-the-zone-list-in-sync))

## Git

([CONTRIBUTING.md](CONTRIBUTING.md#branches))

- Never commit to `main`. Every push to `main` deploys to production.
- Branch off the latest `main`, named `type/issue-number-short-description`.
- Conventional Commits: `type: short summary in the imperative mood`, types
  `feat` / `fix` / `docs` / `style` / `refactor` / `test` / `chore`. Bodies
  say why, not what.
- Keep PRs inside one zone where possible, link the issue with
  `Closes #<n>`, and never force-push once review has started.

## Board and acceptance

- Use native **Blocked by** dependencies; do not parse issue-body references or
  recreate a blocked label. Dependencies and ready never move progress Status.
- Closing-linked PRs drive development/review; `on hold` is an explicit pause.
  `Closes #<n>` is only for full issue scope. Use a plain reference for partial
  delivery and retain unfinished hosted acceptance in an open issue.
- Automation reports and deployment evidence do not prove final acceptance or
  authorize closing an epic. See [.github/PROJECT-BOARD.md](.github/PROJECT-BOARD.md).
- Automation changes run `node --test .github/scripts/*.test.cjs` from the repo
  root in addition to the client gates and taxonomy check.
