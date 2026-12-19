# Candidate profile and application UI

The bare `/apply` path redirects to `/careers#open-positions` in every
environment. Careers is the entry point for applications. The
[recruitment preview](../flags.md#recruitment-preview) enables individual role
pages in development and on protected Preview deployments.

## Database preview

Browse open positions on `/careers#open-positions`. Each posting links to
`/apply/<department>/<job-name>`, where
[CandidatePortal](../../../client/src/features/recruitment/components/candidate/CandidatePortal.tsx)
loads that one role with `GET /api/recruitment/postings?posting=<path>`.
Duplicate paths gain a numeric suffix such as `-2`. A published path stays
stable after title changes and closing. Older UUID links redirect to the
published path. The page
shows the department, deadline in Toronto time, summary and description.
If the posting is missing or closes while the page is open, **All open roles**
links back to Careers. Failed requests have a retry action.
The database preview never substitutes sample data.

For an external posting, **Apply externally** opens the validated HTTPS link
in a new tab. The posting page omits the candidate profile and submission
forms. For a UTMIST posting, sign in, complete and save the profile once,
then answer the role’s questions in
[SubmissionForm](../../../client/src/features/recruitment/components/candidate/SubmissionForm.tsx).
Attach a PDF up to 2 MiB if the posting requires a resume or you want to include one,
then select **Submit application**. Any
unsaved profile changes disable submission. The confirmation shows the
submission date. Signed-in applicants can reopen the job link
for their confirmation after the role closes or switches to an external form.

When email delivery is configured, applicants receive a copy of the saved profile
and answers at their matching verified account email. The message states whether
a PDF was attached. The PDF stays in the application.

Edit the [confirmation email template](../../../client/src/features/recruitment/email/application-confirmation.md)
to change the subject or copy. Keep the first line as `Subject: …`, followed by a
blank line. The `{{…}}` placeholders fill in submitted values. Use Markdown
`**bold**` for bold text in the HTML email. The HTML version also renders HTTPS
Markdown links and preserves line breaks. A plain-text copy accompanies it.
The `![UTMIST](cid:utmist-logo)` line places the embedded UTMIST logo in the HTML signature.

The candidate profile saves first and last names separately. For older profiles,
the first word of the account name fills the first name field and the rest fills
the last name field. Applicants can correct either field before saving. Applicants
who use one name can leave the last name blank on the standard form.

The submission includes the combined name, account email, optional phone, year, school,
field of study and expected graduation year as displayed on the form.
Only the file selected on this application is attached. Profile edits and
later uploads leave previous submissions unchanged. An interrupted request
keeps answers and the file in the current tab for retry. A changed posting
or saved profile requires refreshing and reviewing the current values.
See [Contracts](Contracts.md#applications-and-attachments) for persistence
and download access.

[CandidateProfileEditor](../../../client/src/features/recruitment/components/candidate/CandidateProfileEditor.tsx)
loads `GET /api/recruitment/profile` after an open UTMIST posting is found. Signed-out
visitors can sign in at `/auth`. Signed-in candidates use the shared
`CandidateProfileSection` to edit their name, phone, year, school, field of study
and expected graduation year. Email is read-only. Saving requires a name, year,
school and field of study. An optional phone number must contain ten digits.
Clearing it sends an empty string. The editor writes member year values
(`1` through `4`, `PEY`, `masters`, `phd`) and preserves the education level
and graduation month. Apply the [study year migration](../../../client/supabase/migrations/20261217000000_allow_pey_study_year.sql)
after the recruitment schema so PEY/ASIP saves as `PEY`. Existing `5+` records
remain valid.

The editor sends the loaded profile ID in `X-Expected-User-Id` on
`PATCH /api/recruitment/profile`. The [handler](../../../client/src/features/recruitment/api/profile.ts)
always selects the row from the authenticated session. It rejects a mismatched
header with HTTP 409 before writing. Account changes discard the old draft,
and an expired session prompts sign-in. A temporary save failure keeps the
draft available for retry.

## Fixture preview

`CandidateApplicationFlow` provides an isolated fixture for component tests
and accepts optional `adapter`, `candidateId`, and
`initialPostingId` props. The default demo uses the Video Editor posting from
the recruitment catalog and an isolated in-memory candidate session. Changes
last for the lifetime of the adapter. Use synthetic data only.

The demo shows submitted roles and candidate-safe stages below the form,
including closed postings. When the requested role is unavailable, it also
links to Careers. The form checks both name fields on save and validates
required answers for the current membership choice on submission.
`candidate-form-utils.ts` maps `RecruitmentAdapterError` codes to inline alerts
and field messages. Initial load failures offer a retry action.

## Visual reference

The [desktop](../assets/recruitment/candidate-desktop.png) and
[mobile](../assets/recruitment/candidate-mobile.png) design references show the
earlier candidate layout with synthetic data.

The [Figma application form](https://www.figma.com/design/NO6Ltgze2CTZucVxSdBwVf/utmist-website?node-id=355-102)
uses a lavender panel, Instrument Sans, numbered sections, white 56px fields,
and a pill submit action. `components/recruitment-theme.ts` scopes the shared
recruitment palette without changing the site theme. The form uses shared
`Input`, `Textarea`, and `Button` primitives and a `PillButton` for submission.
Role details use the same Instrument Sans, section headings, and muted copy
as the public site. Application history uses a smaller card heading. Form
labels and choices use the base text size.

The fixture preview starts with the [Video Editor sample](https://www.figma.com/design/NO6Ltgze2CTZucVxSdBwVf/utmist-website?node-id=321-35).
Careers lists the open positions. Apply now jumps to the form for this role. `candidate/MistyDeck.tsx` flips through three cards on activation using the local
artwork in character folders under `client/public/recruitment/`. Reduced-motion mode switches directly to the next face. The submission confirmation and application history show the candidate-safe stage.

## Video Editor sample

- `candidate/video-editor-fixture.ts` adds the Content posting and questions
  to the demo catalog shared by the candidate and reviewer tests.
  `VideoEditorDescription.tsx` renders the department introduction,
  responsibilities, and qualifications.
- `CandidateProfileSection.tsx` combines the sample's first and last names
  into the existing profile name. The account email remains read-only.
  Other roles keep the minimal profile editor and their own questions.
- `VideoEditorQuestions.tsx` collects faculty, links, prior involvement,
  interests and written responses as ordinary posting answers. Membership
  responses have no effect on account permissions. Both member sections
  appear until the candidate picks one. The visible sections then renumber
  consecutively, and only applicable answers are submitted.
  Candidates may select up to three interests and enter up to 200 words
  for the motivation essay.
- The file picker checks a local PDF, DOC or DOCX file up to 10 MB. Neither
  the file nor its name is submitted. Live resume storage belongs to #298.
