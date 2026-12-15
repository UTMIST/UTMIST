# Candidate profile and application UI

[`/apply`](../../../client/src/features/recruitment/pages/apply.tsx) defaults
to `LegacyApplicationForm`. Its [submission handler](../../../client/src/features/recruitment/api/apply.ts)
validates fields and returns a response without saving the application.

To preview the [recruitment contracts](Contracts.md) with synthetic data,
open `/apply?fixture=1` locally or on Preview. Vercel Production ignores
`fixture=1`. Changes in this flow last only for the lifetime of the adapter.

## Structure

- `client/src/features/recruitment/pages/apply.tsx` — selects the legacy
  form or the fixture preview.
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

## Visual reference

The application form follows [the Figma application form](https://www.figma.com/design/NO6Ltgze2CTZucVxSdBwVf/utmist-website?node-id=355-102): lavender panel, Instrument Sans, numbered sections, white 56px fields, and a pill submit action. `components/recruitment-theme.ts` scopes the shared recruitment palette without changing the site theme. The form composes shared `Input`, `Textarea`, and `Button` primitives.

The contract remains authoritative: the minimal profile and posting-specific questions replace the design's longer membership questionnaire. Native posting radios, validation, save/submit errors, and the application receipt remain functional. The existing site navigation, role-detail hero, and decorative card prototype are outside this form update. The application history follows the form.
