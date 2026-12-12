# Candidate profile and application UI

Issue [#377](https://github.com/UTMIST/UTMIST/issues/377) adapts `/apply`
(`client/src/features/recruitment/pages/apply.tsx`) to the recruitment
contracts defined in [Contracts.md](Contracts.md).

## Structure

- `client/src/features/recruitment/pages/apply.tsx` — route entry rendering
  `CandidateApplicationFlow`.
- `client/src/features/recruitment/components/candidate/CandidateApplicationFlow.tsx` —
  orchestrates loading, posting selection, profile saving, and application
  submission through `RecruitmentAdapter`.
- `client/src/features/recruitment/components/candidate/PostingSelector.tsx` —
  lists open postings (`listOpenPostings`) with department badges, close dates,
  and an `Applied` indicator for postings already submitted by the candidate.
- `client/src/features/recruitment/components/candidate/CandidateProfileSection.tsx` —
  minimal candidate profile editor (`name`, `phone`, `year`, `school`,
  `fieldOfStudy`, `graduationYear`) with read-only account email and resume
  status. Admin and department-membership fields are intentionally excluded.
- `client/src/features/recruitment/components/candidate/CandidateApplicationsList.tsx` —
  renders `CandidateApplicationView` items showing only candidate-safe stages
  (`Received`, `Under review`, `Interview`, `Decision`). Reviewer notes,
  reviewer identities, and the internal `waitlisted` state are never displayed.
- `client/src/features/recruitment/components/candidate/candidate-form-utils.ts` —
  validation, phone formatting, and `RecruitmentAdapterError` mapping helpers.

## Adapter composition and fixture preview

Normal visits to `/apply` continue to render `LegacyApplicationForm` (which
submits to `/api/apply`) until live persistence replaces it in
[#378](https://github.com/UTMIST/UTMIST/issues/378). The fixture-backed
`CandidateApplicationFlow` is isolated to non-production previews via
`/apply?fixture=1` (`VERCEL_ENV === "production"` always ignores `?fixture=1`).

`CandidateApplicationFlow` accepts optional `adapter`, `candidateId`, and
`initialPostingId` props. When omitted, it creates an isolated in-memory
`createFixtureRecruitmentAdapter` pinned to `2026-11-01T15:00:00.000Z` (inside
the seeded posting window) and loads the first synthetic candidate
(`candidate-alice`).

Because all reads and writes go through `RecruitmentAdapter`, live persistence,
authenticated user resolution, and resume upload storage can be wired in
[#378](https://github.com/UTMIST/UTMIST/issues/378) without rewriting the UI.

## Validation and error states

- **Client-side validation:** requires a selected posting, required profile
  fields (`name`, `year`, `school`, `fieldOfStudy`), valid 10-digit phone
  numbers when provided, and non-empty responses for every required posting
  question.
- **Adapter errors:** maps `RecruitmentAdapterError` codes (`validation`,
  `conflict`, `unavailable`, `authentication_required`, `forbidden`, `unknown`)
  to accessible inline alerts and field-level messages (`details.field`), with
  retry support on initial load failures.
