# Candidate profile and application UI

[`/apply`](../../../client/src/features/recruitment/pages/apply.tsx) defaults
to `LegacyApplicationForm`. Its [submission handler](../../../client/src/features/recruitment/api/apply.ts)
validates fields and returns a response without saving the application.

Enable [Web-Redesign](../flags.md#recruitment-preview) and open
`/apply` with synthetic data. The preview uses a compact shared MISTMatch navbar above the posting title
and application action. Its Video Editor posting and questions come from code fixtures.
Changes last for the lifetime of the in-memory adapter.

## Application history

The candidate can review all submitted roles and their current stages below the
form, including closed postings. The Video Editor profile validates both name
fields on save and keeps the phone field available across posting changes.
Submission rechecks the questions for the current membership choice.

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
  `fieldOfStudy`, `graduationYear`) with read-only account email and year-of-study radios. Admin and department-membership fields are intentionally excluded.
- `client/src/features/recruitment/components/candidate/candidate-form-utils.ts` —
  validation, phone formatting, and `RecruitmentAdapterError` mapping helpers.

## Adapter composition and fixture preview

`CandidateApplicationFlow` accepts optional `adapter`, `candidateId`, and
`initialPostingId` props. When omitted, it creates an isolated in-memory
`createFixtureRecruitmentAdapter` pinned to `2026-11-01T15:00:00.000Z` (inside
the seeded posting window) and loads the first synthetic candidate
(`candidate-alice`).

Because all reads and writes go through `RecruitmentAdapter`, live persistence,
authenticated user resolution and résumé storage can be integrated separately.
See [profile data #378](https://github.com/UTMIST/UTMIST/issues/378),
[application persistence #380](https://github.com/UTMIST/UTMIST/issues/380)
and [résumé integration #298](https://github.com/UTMIST/UTMIST/issues/298).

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

The [desktop](../assets/recruitment/candidate-desktop.png) and
[mobile](../assets/recruitment/candidate-mobile.png) design references show the
earlier candidate layout with synthetic data.

The application form follows [the Figma application form](https://www.figma.com/design/NO6Ltgze2CTZucVxSdBwVf/utmist-website?node-id=355-102): lavender panel, Instrument Sans, numbered sections, white 56px fields, and a pill submit action. `components/recruitment-theme.ts` scopes the shared recruitment palette without changing the site theme. The form composes shared `Input`, `Textarea`, and `Button` primitives. Role details use the same Instrument Sans, section headings, and muted copy as the public site. Application history uses a smaller card heading. Form labels and choices use the base text size.

The candidate preview starts with the [Video Editor sample](https://www.figma.com/design/NO6Ltgze2CTZucVxSdBwVf/utmist-website?node-id=321-35).
Back to Open Positions reveals the role selector and Apply now jumps to the
form. `candidate/MistyDeck.tsx` flips through three cards on activation using the local
artwork in `client/public/recruitment/`. Reduced-motion mode switches directly to the next face. Prior submissions mark the corresponding
roles as Applied. The submission confirmation shows the candidate-safe stage.

## Video Editor sample

- `candidate/video-editor-fixture.ts` adds the Content posting and questions
  only to the candidate preview seed. `VideoEditorDescription.tsx` renders
  the department introduction, responsibilities and qualifications.
- `CandidateProfileSection.tsx` combines the sample's first and last names
  into the existing profile name. The account email remains read-only.
  Other roles keep the minimal profile editor and their own questions.
- `VideoEditorQuestions.tsx` collects faculty, links, prior involvement,
  interests and written responses as ordinary posting answers. Membership
  responses have no effect on account permissions. Both member sections
  appear until the candidate picks one. Only applicable answers are submitted.
  Candidates may select up to three interests and enter up to 200 words
  for the motivation essay.
- The file picker checks a local PDF, DOC or DOCX file up to 10 MB. Neither
  the file nor its name is submitted. Live résumé storage belongs to #298.
