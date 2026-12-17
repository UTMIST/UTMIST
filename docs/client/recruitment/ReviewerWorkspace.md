# Reviewer list and detail workspace

Issue [#381](https://github.com/UTMIST/UTMIST/issues/381) adapts `/applicants`
and `/applicants/[profile]` to the typed recruitment contract defined in
[Contracts.md](Contracts.md).

## Access control

The queue, applicant detail, and Positions pages use `requireAdmin()` at the server-component boundary. The
current gate reads the `admin` boolean on the signed-in user?s `public.user`
profile.

- `client/src/features/recruitment/pages/applicants.tsx`
- `client/src/features/recruitment/pages/applicant-profile.tsx`
- `client/src/features/recruitment/pages/positions.tsx`

Department restrictions are enforced in addition to the admin guard through
`RecruitmentAdapter` (`listReviewerApplications`, `getReviewerApplication`,
`transitionApplication`, `addReviewerNote`). Feature flags never grant data
access.

With [Web-Redesign](../flags.md#recruitment-preview) enabled, both
routes use in-memory data. Detail links and
return links preserve the selected synthetic reviewer. Year filters accept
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

`/applicants/positions` uses the same reviewer scope and in-memory adapter as
the applicant queue. The Applications and Positions links share a layout so
the active pill can slide between them during navigation. Applicant detail uses
the Back to applicants link. Both list views share the
sidebar, summary cards, and heading spacing through `ReviewerWorkspace`.
On Applications, search, department, position, and stage
stay visible. More filters contains year, program, and résumé options and
shows how many of those filters are active. On
desktop the filter sidebar starts directly below the site navbar. Both list
views can hide or show the sidebar without resetting filters. Misty
overlaps the bottom corner of the final summary card on desktop and is
hidden in the mobile layout.
`ReviewerTableGroup` aligns group headings, row spacing, and review links.
On narrow screens, both lists display rows as cards with a footer for the
review link and controls. Application cards show the submission time and
résumé status above the footer, with the stage control beside the review link.
Position cards group the open switch and close date in the footer. The switch
and date stack on the narrowest screens.
The Positions table filters by
department, position, status,
applicant presence, and close date. Its View links open the queue filtered
to that position and reviewer.

Open postings closing within 30 days are grouped under Scheduled to close.
The status switch slides as its posting moves to the matching group. With
reduced motion enabled the switch and group update immediately.
The New position form uses the shared input and pill button styles. Its fields
stack on mobile, and the title and department sit side by side on wider
screens. The form, status switches, and close date inputs update the browser's
in-memory reviewer workspace. The candidate form reads the current
posting catalog when it opens. Dates are interpreted in UTC. Changes reset
when the browser reloads.

## Contract decisions

- **Stage controls (`ALLOWED_STAGE_TRANSITIONS`):** the Change stage picker lists choices from
  the contract transition table, excluding `interview_scheduled` because that
  stage is owned by `bookInterview`. Terminal stages (`accepted`, `rejected`)
  expose no further transitions.
- **Notes-only assessment (Decision A9):** reviewer assessment uses attributed
  free-text notes (`ReviewerNote` with author and timestamp). There is
  intentionally no numeric score or rubric field.

## Fixture preview and live integration

When no `adapter` prop is supplied, both views share a lazily-initialized
`createFixtureRecruitmentAdapter` pinned to `2026-11-01T15:00:00.000Z` so
stage changes and notes made in the detail view stay visible when returning to
`/applicants`. Unit tests inject isolated fixture adapters via props.

To test department isolation, enable the flag and open the reviewer queue
as a testing admin. The selector shows the synthetic reviewer and their
departments. Switching reviewers updates that description and clears all
filters. The reviewer workspace reads its data from the fixture adapter.

Because all reviewer reads and writes go through `RecruitmentAdapter`, live
database integration (department-scoped applicant queries, reviewer note
persistence, stage transitions, and signed resume links — tracked in the
downstream W1 live-integration tasks under epic
[#274](https://github.com/UTMIST/UTMIST/issues/274)) can swap in a live
adapter without rewriting these UI components.

## Visual reference

The [desktop](../assets/recruitment/reviewer-desktop.png) and
[mobile](../assets/recruitment/reviewer-mobile.png) design references show the
reviewer layout before typography was aligned with the shared site styles.

The queue uses [the Figma reviewer dashboard](https://www.figma.com/design/NO6Ltgze2CTZucVxSdBwVf/utmist-website?node-id=336-713) for its lavender sidebar, summary cards, stage-grouped tables, pill actions, Instrument Sans typography, and Misty artwork. The sidebar stacks above results on smaller screens; rows stack into cards on narrow screens. Only stages represented in the filtered response appear, with counts derived from that same response. Applicant detail uses the same typography and card treatment, preserving its stage and note controls. Shared palette tokens live in `components/recruitment-theme.ts`.

Summary counts describe the currently loaded, department-scoped results; the total becomes “Matching applications” when filters apply. Loading and failed requests show a dash instead of a misleading count. Interview counts include scheduled and completed interviews. These are computed locally from the adapter response, with no additional database access.

The frontend layout supplies the shared navbar. The queue uses the public
site?s Instrument Sans, section headings, and muted text for secondary
information. The adapter provides résumé timestamps but no file URLs, membership status
or portfolio links. The sidebar and table use only available fields. The
original icons and moon artwork live under `client/public/recruitment/`.
