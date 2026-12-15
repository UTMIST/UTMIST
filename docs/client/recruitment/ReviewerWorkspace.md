# Reviewer list and detail workspace

Issue [#381](https://github.com/UTMIST/UTMIST/issues/381) adapts `/applicants`
and `/applicants/[profile]` to the typed recruitment contract defined in
[Contracts.md](Contracts.md).

## Access control

Both route pages keep `requireAdmin()` at the server-component boundary:

- `client/src/features/recruitment/pages/applicants.tsx`
- `client/src/features/recruitment/pages/applicant-profile.tsx`

Department restrictions are enforced in addition to the admin guard through
`RecruitmentAdapter` (`listReviewerApplications`, `getReviewerApplication`,
`transitionApplication`, `addReviewerNote`). Feature flags never grant data
access.

## Structure

- `client/src/features/recruitment/components/ApplicantsPageClient.tsx` —
  department-scoped reviewer queue supporting search (candidate name, email,
  posting), `ApplicationStage` filtering, posting filtering, preview reviewer
  switching, and loading/empty/error states.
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

## Contract decisions

- **Stage controls (`ALLOWED_STAGE_TRANSITIONS`):** buttons are derived from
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

Because all reviewer reads and writes go through `RecruitmentAdapter`, live
database integration (department-scoped applicant queries, reviewer note
persistence, stage transitions, and signed resume links — tracked in the
downstream W1 live-integration tasks under epic
[#274](https://github.com/UTMIST/UTMIST/issues/274)) can swap in a live
adapter without rewriting these UI components.

## Visual reference

The queue uses [the Figma reviewer dashboard](https://www.figma.com/design/NO6Ltgze2CTZucVxSdBwVf/utmist-website?node-id=336-713) for its lavender sidebar, summary cards, compact table, pill actions, Instrument Sans typography, and Misty artwork. The sidebar stacks above results on smaller screens; the table scrolls within its container. Shared palette tokens live in `components/recruitment-theme.ts`.

Summary counts describe the currently loaded, department-scoped results; the total becomes “Matching applications” when filters apply. Loading and failed requests show a dash instead of a misleading count. Interview counts include scheduled and completed interviews. These are computed locally from the adapter response, with no additional database access.

The current contract's stage labels, search/posting/stage filters, and attributed notes remain authoritative. Extra membership filters, signed resume links, a positions-management tab, and in-row stage mutations from the mockup are not added by the styling pass. Stage transitions remain in the existing guarded detail workflow.

The original artwork is downloaded into `client/public/recruitment/`: `misty-moon.png`, `application.svg`, `filter-arrow.svg`, and `view-arrow.svg`. Keep the moon's crop and rotation, and the SVGs' native dimensions. No expiring Figma asset URL is used at runtime.
