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
