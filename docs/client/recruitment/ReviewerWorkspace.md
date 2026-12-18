# Reviewer list and detail workspace

Issue [#381](https://github.com/UTMIST/UTMIST/issues/381) adapts `/applicants`
and `/applicants/[profile]` to the typed recruitment contract defined in
[Contracts.md](Contracts.md).

## Access control

The queue and applicant detail require `requireAdmin("recruitment")`. Positions
uses `getPositionsAccess()` to check the same department roles. All three pages require `MISTMatch` and current grants.
The [recruitment preview](../flags.md#recruitment-preview) is available in
local development and Vercel Preview. Production returns a 404 to authorized
staff.

- `client/src/features/recruitment/pages/applicants.tsx`
- `client/src/features/recruitment/pages/applicant-profile.tsx`
- `client/src/features/recruitment/pages/positions.tsx`

The server keeps only synthetic reviewers whose departments are all covered
by the Recruitment roles. The `reviewer` parameter can select only from this list.
An unknown or unauthorized ID selects the first permitted reviewer. An empty
list shows an empty state. The `posting` parameter narrows the selected queue.

Use these synthetic department IDs in isolated tests. Live grants use the
website's actual department UUIDs.

| Department | Fixture UUID |
| --- | --- |
| Engineering | `00000000-0000-4000-8000-000000000101` |
| Academics | `00000000-0000-4000-8000-000000000102` |
| Content | `00000000-0000-4000-8000-000000000103` |

The fixture adapter enforces its reviewer limits through
`RecruitmentAdapter` (`listReviewerApplications`, `getReviewerApplication`,
`transitionApplication`, `addReviewerNote`). Feature flags never grant data
access.

The queue and detail use in-memory data. Detail links and return links preserve
the selected synthetic reviewer. Year filters accept
stored member values and fixture labels.

## Structure

- `client/src/features/recruitment/components/ApplicantsPageClient.tsx` —
  department-scoped reviewer queue supporting search (candidate name, email,
  posting), stage, department and posting filters,
  and loading/empty/error states. Year, program and résumé presence narrow
  the returned rows locally.
- `components/reviewer/ReviewerTable.tsx` — renders one stage group with
  submission timestamps in UTC, résumé status, inline stage changes and
  full application links. Each group sorts by submission date, oldest first
  by default. Successful transitions reload the scoped results. Failed changes
  leave the stage in place and show the error beside the control.
- `client/src/features/recruitment/components/ApplicantProfileClient.tsx` —
  loads a single `ReviewerApplicationView` by application ID and wires stage
  transitions and note creation to `RecruitmentAdapter`.
- `client/src/features/recruitment/components/reviewer/ReviewerDetailPanel.tsx` —
  displays candidate profile details, posting & department context, interview
  booking status, stage history, posting question responses, stage transition
  controls, and attributed free-text reviewer notes.
- `client/src/features/recruitment/components/reviewer/StageBadge.tsx` and
  `reviewer-utils.ts` — stage labels/styles, allowed reviewer transitions,
  error formatting, and the default in-memory fixture adapter.

## Positions

`/applicants/positions` opens `DatabasePositions`. A current department
Recruitment role is required. Signed-out visitors
go to `/auth`. During the check, the page shows a loading message. Signed-in
visitors who cannot enter see guidance for linking Misty, inactive membership,
missing department grants, a website profile mismatch or an unavailable
permission service. **Check access again** repeats the server check. A failed
lookup never loads staff data or grants permission.

The Applications and Positions links share a layout so
the active pill can slide between them during navigation. Applicant detail uses
the Back to applicants link. Both list views share the sidebar, summary cards,
and heading spacing through `ReviewerWorkspace`. Both lists let reviewers hide
or show the sidebar without resetting filters. Applications shows search,
department, position, and stage in the sidebar. **More filters** contains
year, program, and résumé options and shows how many are active. On desktop,
the round toggle and divider move to the sidebar edge as the content snaps to
its new width. Misty overlaps the last summary card. On mobile, the toggle
stays in the toolbar and the summary omits Misty.

`ReviewerTableGroup` aligns group headings, row spacing, and links. On narrow
screens, application cards put the submission time and résumé status above
the stage control and review link. Position cards group the open switch, close
date, and posting link in a footer. The switch and date stack on the narrowest
screens. The Positions table filters by department, position, status, applicant
presence, and close date. The posting link opens the candidate page for an open
posting.

The server rechecks department roles on each request. Only authorized
departments appear, including those with no postings. Each role permits
viewing applicant counts, creating positions and updating deadlines and
status. Drafts are excluded.

Open postings closing within 30 days are grouped under Scheduled to close.
The status switch slides as its posting moves to the matching group and
retains keyboard focus when the row stays visible. With reduced motion
enabled the switch and group update immediately.

The New position form uses the shared input and pill button styles. Its fields
stack on mobile, and the title and department sit side by side on wider
screens. Enter a summary, description, closing date and HTTPS application
destination. Creation publishes the position immediately. Deadlines use
the end of the selected UTC day. Extend an expired deadline before reopening.
Switching accounts clears rows and unsaved changes. After a write the client
fetches saved values and current permissions. If
the refresh fails, reload the list without resubmitting the form.

## Contract decisions

- **Stage controls (`ALLOWED_STAGE_TRANSITIONS`):** the Change stage picker lists choices from
  the contract transition table, excluding `interview_scheduled` because that
  stage is owned by `bookInterview`. Terminal stages (`accepted`, `rejected`)
  expose no further transitions.
- **Notes-only assessment (Decision A9):** reviewer assessment uses attributed
  free-text notes (`ReviewerNote` with author and timestamp). There is
  intentionally no numeric score or rubric field.

## Fixture preview and live integration

The queue and applicant detail share a lazily initialized
`createFixtureRecruitmentAdapter` pinned to `2026-11-01T15:00:00.000Z` so
stage changes and notes made in the detail view stay visible when returning to
`/applicants`. Unit tests inject isolated fixture adapters via props.

To test department isolation, use a synthetic account with Recruitment roles
for two fixture departments. The queue selector shows the permitted reviewers.
Switching reviewers updates the department description and clears all filters.
With a single permitted reviewer the queue hides the selector.

The queue and detail views use `RecruitmentAdapter` for applicant operations.
Live integration under [#274](https://github.com/UTMIST/UTMIST/issues/274)
must check grants and scope each query on the server, including counts,
notes, stage changes and résumé links. The browser's fixture selection
cannot authorize a live request.

## Visual reference

The [desktop](../assets/recruitment/reviewer-desktop.png) and
[mobile](../assets/recruitment/reviewer-mobile.png) design references show the
reviewer layout before typography was aligned with the shared site styles.

The queue uses [the Figma reviewer dashboard](https://www.figma.com/design/NO6Ltgze2CTZucVxSdBwVf/utmist-website?node-id=336-713) for its lavender sidebar, summary cards, stage-grouped tables, pill actions, Instrument Sans typography, and Misty artwork. The sidebar stacks above results on smaller screens; rows stack into cards on narrow screens. Only stages represented in the filtered response appear, with counts derived from that same response. Applicant detail uses the same typography and card treatment, preserving its stage and note controls. Shared palette tokens live in `components/recruitment-theme.ts`.

Summary counts describe the currently loaded, department-scoped results; the total becomes “Matching applications” when filters apply. Loading and failed requests show a dash instead of a misleading count. Interview counts include scheduled and completed interviews. These are computed locally from the adapter response, with no additional database access.

The frontend layout supplies the shared navbar. The queue uses the public
site's Instrument Sans, section headings, and muted text for secondary
information. The adapter provides résumé timestamps but no file URLs, membership status
or portfolio links. The sidebar and table use only available fields. The
original icons and moon artwork live under `client/public/recruitment/`.
