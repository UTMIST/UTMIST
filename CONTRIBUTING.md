# Contributing

Use this guide to take a change from an issue to `main`. For your first
checkout, follow [local setup](docs/Setup.md). For team responsibilities
and review expectations, see [onboarding](docs/ONBOARDING.md). The
[documentation index](docs/README.md) links to the individual feature guides.

## Picking something to work on

All work starts from an [issue](https://github.com/UTMIST/UTMIST/issues).

An [area](docs/AREAS.md) describes the work an issue needs. Choose
`content` for copy and data, `product` for visitor-facing changes,
`engineering` for code maintenance or documentation, and `coordination`
for decisions and assignments.

- **First contribution?** Filter by
  [`good first issue`](https://github.com/UTMIST/UTMIST/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).
  These are scoped so you can finish them without deep context on the codebase.
- Choose [unassigned, unblocked work](https://github.com/UTMIST/UTMIST/issues?q=is%3Aissue+is%3Aopen+-label%3Aepic+-is%3Ablocked+no%3Aassignee).
  Start with the highest priority you can take, from `P0` through `P3`.
  The [`ready` label](#blocked-and-ready) highlights previously blocked issues
  whose dependencies have closed.
- **Comment on the issue to claim it.** Check that you're assigned so others
  can see who is working on it.
- To propose work, [file a task](https://github.com/UTMIST/UTMIST/issues/new?template=task.yml),
  [report a bug](https://github.com/UTMIST/UTMIST/issues/new?template=bug_report.md)
  or [request a feature](https://github.com/UTMIST/UTMIST/issues/new?template=feature_request.md).

If you get stuck or go quiet on an issue, say so in a comment and unassign
yourself. Stalled-but-assigned issues are worse than open ones.

## Blocked and ready

Record prerequisites under **Relationships → Blocked by** on the issue.
Use [`is:blocked`](https://github.com/UTMIST/UTMIST/issues?q=is%3Aissue+is%3Aopen+is%3Ablocked)
to find dependent issues and `-is:blocked` to exclude them.

The [readiness workflow](.github/workflows/blocked-ready-automation.yml)
manages the `ready` label until project automation is enabled. It applies to
unassigned issues with at least one dependency and all blockers closed.
After activation, the [board workflow](.github/workflows/project-board.yml)
also checks for Not Started status, holds and open closing-linked PRs.
Leave the label to the active workflow.

The [project board](https://github.com/orgs/UTMIST/projects/12) uses **Status**
only for progress: **Not Started → In Development → In Review → Done**.
The board workflow follows closing-linked PRs: drafts/changes requested mean
In Development; review-ready or approved PRs mean In Review. Closed issues and
merged/closed PRs become Done. Dependencies and `ready` never change Status:
work can be in development and blocked simultaneously. Apply `on hold` for an
explicit pause; held work is Not Started and unavailable to pick up.

Use `Closes #123` only when merging completes the entire issue. For partial
work, use `Part of #123` and keep remaining acceptance in an open issue. The
workflow never closes implementation issues or epics. See the
[automation runbook](.github/PROJECT-BOARD.md) for multiple-PR behavior,
credentials, rollout and recovery, weekly exception reports and deployment evidence.

A scheduled sweep picks up changes to dependency links. Run the active
workflow from the Actions tab to refresh them sooner.

## Zones & ownership

[Zones](docs/ZONES.md) describe code ownership. The [PR labeler](.github/labeler.yml)
matches changed paths to `zone: <name>` labels, and [CODEOWNERS](.github/CODEOWNERS)
routes review. Keep a PR within one zone where practical. Explain changes that
span multiple zones in the description.

## Branches

Branch off the latest `main`:

```bash
git checkout main
git pull
git checkout -b feat/142-add-events-filter
```

Name branches `type/issue-number-short-description`, using the same types as
commits below. The issue number is what lets a reviewer find the context.

Never commit directly to `main` — it deploys to production on every push.

## Commits

Write [Conventional Commits](https://www.conventionalcommits.org/):

```
type: short summary in the imperative mood
```

| Type | For |
| --- | --- |
| `feat` | A new user-facing capability |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `style` | Formatting, no behaviour change |
| `refactor` | Restructuring with no behaviour change |
| `test` | Adding or fixing tests |
| `chore` | Tooling, CI, dependencies |

```
feat: add department filter to events page
fix: prevent duplicate resume upload on double submit
chore: bump next to 16.0.8
```

If the change needs explaining, add a body after a blank line and say **why**,
not just what. The diff already shows what changed; it cannot show what you were
working around or what you ruled out.

## Before you push

From the repository root, run the three required local checks.

```bash
cd client
npm run lint && npm run typecheck && npm test
```

All three must pass. Run `npm run lint:fix` for automatically fixable errors.
Installing dependencies with `npm ci` configures the [pre-commit hook](.husky/pre-commit)
to run the same checks.

Add [behaviour tests](docs/client/Testing.md) for new or fixed behaviour.
For copy, styling or documentation changes, verify the result directly.
Check links, headings and code examples in the rendered Markdown.

If you change area or zone definitions, also run `node scripts/check-taxonomy.mjs`
from the repository root. See [taxonomy consistency](docs/ZONES.md#keeping-the-zone-list-in-sync).

## Pull requests

Push your branch and open a PR against `main`. Use the
[PR template](.github/pull_request_template.md) to explain what changed,
why, which issue it closes and how to verify it. Include screenshots for
visual changes.

- **Link the issue** with `Closes #142` so it closes on merge.
- **Keep PRs small.** The [size labeler](.github/workflows/pr-size-label.yml)
  counts additions and deletions. For larger changes, explain how to review them.
- **Mark it draft** if it is not ready — a draft PR is a good way to get early
  feedback without asking anyone to do a full review.

### What CI checks

Every PR targeting `main` runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml). Its
required `build` job also runs on pushes to `main` and on merge-group commits
targeting `main`:

| Step | Fails when |
| --- | --- |
| Lint | ESLint reports an error (warnings do not fail the build) |
| Typecheck | TypeScript reports an error |
| Test | Any Jest test fails |
| Database guard tests | The [target checks](scripts/verify-database-target.test.mjs) fail |
| Build | Target validation, Payload file generation or `next build` fails |

Same-repository PRs get a Vercel Preview after these checks, except for
Dependabot PRs. Merge groups run the checks without deploying. A successful
push build on `main` triggers [production deployment](client/README.md#deployment).

### Review

The owners of the zones your PR touches review it (requested automatically
via CODEOWNERS) and either approve or request changes. The turnaround
expectation — 48 hours, both directions — is in
[docs/ONBOARDING.md](docs/ONBOARDING.md#pull-requests). Push follow-up
commits to the same branch; do not force-push once review has started, as it
makes review comments hard to follow.

Receiving review: it is fine to push back. If a suggestion seems wrong, say so
and explain why — that conversation is the point. Do not silently apply a change
you believe is incorrect.

Once approved and checks pass, a maintainer merges through the
[merge queue](#merge-queue-on-main) when enforcement is enabled. Delete your
branch after the PR lands.

### Merge queue on `main`

CI supports GitHub's native merge queue, following the same setup as
[Misty](https://github.com/UTMIST/Misty/pull/254). Web targets `main` directly;
there is no staging branch. Queue enforcement is configured separately in
GitHub, so merging the workflow change does not enable it automatically.

Once enabled, get the required approval and green PR checks, then use
**Merge when ready** to enter the queue. GitHub tests your changes with the
latest `main` and any PRs ahead of yours. If the required check fails or times
out, GitHub removes the PR from the queue; inspect the failure, fix it, and
requeue. A successful merge triggers the normal production deployment.

**Operator rollout:**

1. Merge the workflow support through the existing PR process and confirm
   that CI on `main` passes before enabling queue enforcement.
2. In GitHub **Settings → Rules → Rulesets**, add an active branch ruleset
   named **Main merge queue**, targeting exactly `refs/heads/main`, with
   **Require merge queue** and no bypass actors. Keep the existing branch
   protection and `main branch protection` ruleset. Use these initial settings,
   matching Misty's queue except for the merge method:

   | Setting | Initial value |
   | --- | --- |
   | Merge method | Squash (preserves web's required linear history) |
   | Build concurrency | 1 |
   | Minimum / maximum PRs per merge | 1 / 1 |
   | Wait time for the minimum group size | 1 minute |
   | Only merge non-failing pull requests | Enabled |
   | Status check timeout | 30 minutes; increase if CI runs approach it |

3. Preserve the required `build` check from GitHub Actions, one approving
   review, linear history, and the existing protections against force pushes,
   deletion, and admin bypass. Turn off **Require branches to be up to date
   before merging** in the existing branch protection once the queue is
   active; the queue tests against the latest `main` instead.
4. Queue a small approved PR. Confirm `build` runs and succeeds on the
   `merge_group` commit before the PR lands, then verify the production
   deployment. Queue validation runs lint, typecheck, tests, and the Next.js
   build. The Preview job runs only for eligible PR events, and production
   deployment runs only after a push to `main`.

`build` is the required status check; do not require `preview` or `deploy`
for queued commits. Any future required check must also report on
`merge_group`, without path filters that could leave it waiting indefinitely.
Keep checkout on the event's ref so CI tests the combined changes.

To roll back, restore **Require branches to be up to date before merging**
and disable the **Main merge queue** ruleset, retaining the required checks,
reviews, and other branch protections. The `merge_group` trigger can stay.
See GitHub's [merge queue documentation](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue)
for queue settings and failure handling.

## Dependency updates

[Dependabot](.github/dependabot.yml) opens dependency PRs every Monday morning —
one set for the npm packages in `client/`, one for the actions in
`.github/workflows/`. They are labelled `dependencies` and `zone: devex`. The npm
cooldown is seven days by default and fourteen days for major releases.

Related packages are grouped into a single PR (`next`, `react`, `supabase`,
`tailwind`, `testing`, `lint-and-types`), because bumping one of those without
the others just produces a type error. Everything else ships as one
minor-and-patch PR per week, with each major update on its own.

Reviewing one:

- **Read the release notes** in the PR body before the diff. For a grouped or
  patch-level PR that is usually the whole review — CI has already linted,
  typechecked, tested and built it.
- **Review major updates closely**, including those in named groups. Check
  migration notes for changed defaults, runtime requirements or removed APIs.
- **Dependabot PRs do not get a Vercel preview** ([why](.github/workflows/ci.yml)).
  If a bump could move the UI — Next, Tailwind, a component library — push the
  branch under your own name and open a PR from it to get a preview.
- **If one breaks CI**, do not merge around it. Either fix it forward in a
  commit on the same branch, or comment `@dependabot ignore this major version`
  and open an issue for the upgrade so it does not silently reappear.

`@dependabot rebase`, `@dependabot recreate` and `@dependabot reopen` work as
comments on the PR too.

## Code conventions

Match the surrounding code. Beyond that:

- **TypeScript** throughout. `strict` is on; avoid `any`.
- **Tailwind** for styling. Reuse existing tokens and gradient utilities rather
  than adding new one-off colors — see [docs/client/styles/](docs/client/styles/).
- **Path alias:** import from `@/` (mapped to `client/src/`) rather than long
  relative chains.
- **Access control:** any surface exposing applicant data must sit behind
  `requireAdmin()` or `getAdminUser()`. See
  [client/README.md](client/README.md#two-layers-of-protection) — middleware
  alone is not enough.
- **Environment variables:** document every new one in
  [`client/env.example`](client/env.example), and add it to both GitHub Actions
  secrets and the Vercel project settings.
- **Documentation:** if you add a page or component, add a matching note under
  [docs/client/](docs/client/). Keep setup docs and code comments focused on
  current behavior, rationale, and repeatable instructions. Put rollout history,
  dated test results, and one-off verification logs in the related issue or PR.

## Questions

Ask in the team channel, or comment on the issue you are working on. A question
asked early is much cheaper than a PR built on a wrong assumption.
