# Recruitment contracts and fixture adapters

Issue [#376](https://github.com/UTMIST/UTMIST/issues/376) establishes the
feature-owned contract used by candidate, reviewer, and scheduling UI. The
contract lives in `client/src/features/recruitment/types/contracts.ts`; the
representative in-memory implementation lives under
`client/src/features/recruitment/adapters/`.

Import the public barrels:

```ts
import {
  ApplicationStage,
  type RecruitmentAdapter,
} from "@/features/recruitment/types";
import { createFixtureRecruitmentAdapter } from "@/features/recruitment/adapters";
```

The demo and tests use the in-memory `RecruitmentAdapter`.
The database preview uses typed profile, posting, submission and reviewer
operations. Feature flags never grant access to
applicant data. Server components call `requireAdmin("recruitment")` and route
handlers call `getAdminUser("recruitment")`. Both must limit applicant queries
to the granted departments.

## Identifiers and ownership

Identifiers are branded strings so TypeScript catches accidental mixing of a
posting ID, application ID, slot ID, or user ID. Use `recruitmentId(kind,
value)` at database and fixture boundaries.

A candidate, reviewer, and interviewer are roles played by the existing
`user` record. `CandidateId`, `ReviewerId`, and `InterviewerId` therefore all
use the same `UserId` identity; there is no separate candidate account and no
anonymous application method. A candidate becomes a candidate by submitting an
`ApplicationRecord` against a `Posting`.

Every `Posting` contains a `DepartmentSummary`. Reviewer reads and writes
require a reviewer ID and are limited to the departments on that reviewer's
profile. The fixture adapter enforces the same rule expected from the live
adapter.

## Shared stages and candidate visibility

`ApplicationStage` is the only internal workflow enum:

| Internal stage | Candidate view |
| --- | --- |
| `applied` | Received |
| `in_review` | Under review |
| `interview_scheduled` | Interview |
| `interviewed` | Interview |
| `accepted` | Decision: accepted |
| `rejected` | Decision: rejected |
| `waitlisted` | Under review |

`ALLOWED_STAGE_TRANSITIONS` is the central transition table. Scheduling uses
that table too: booking moves an application to `interview_scheduled`, while a
candidate cancellation returns it to `in_review`. Scheduling is not a second
workflow status.

`interview_scheduled` stays in that table but is owned by `bookInterview`.
`transitionApplication` rejects it with `validation`, because an application
parked in the interview stage with no booking could never acquire one: the
booking call would ask for a transition from `interview_scheduled` to itself.

Moving an application out of `interview_scheduled` to `in_review`, `waitlisted`,
`accepted`, or `rejected` releases any interview still ahead of it — the booking
is cancelled and its slot returns to `available`. Leaving a future confirmed
booking behind would strand the slot and block later scheduling actions. A
booking that has already started is left alone as the record of an interview
that happened, and candidate cancellation or rescheduling is rejected with
`conflict` once the original booking has started. A historical (started)
booking does not block scheduling a new interview if the application later
moves through `waitlisted` back into `interview_scheduled`, and candidate and
reviewer views surface the active upcoming booking as current. Rescheduling
also requires the application to still be in `interview_scheduled`, using a
candidate-safe `conflict` message that does not expose internal stages.

Candidate availability (`listAvailability`) returns `CandidateAvailabilitySlot`
(omitting `interviewerId`) so reviewer identities stay private from candidates.
Availability is always filtered against the adapter's clock. A slot whose
`startsAt` has passed is excluded from `listAvailability` and refused by
booking and rescheduling with `conflict`. That check runs again at mutation
time rather than trusting the earlier listing, because a candidate can leave
the scheduler open until the slot they picked expires. A refused reschedule
leaves the existing booking and both slot reservations untouched.

`listOpenPostings` includes a posting only when its status is `open` and
`opensAt <= now < closesAt`. Opening is inclusive and closing is exclusive.
Outside that window, `getPosting` rejects the lookup with `not_found`.
`submitApplication` rechecks the window and rejects the submission with
`unavailable` if the posting has yet to open or has already closed.

Candidate UI receives `CandidateApplicationView`, which has no notes, stage
actors, reviewer identities, or internal waitlist value. Reviewer UI receives
`ReviewerApplicationView`, including attributed free-text notes and stage
history. There is intentionally no score or rubric field.

## Adapter errors

Adapters reject with `RecruitmentAdapterError`. Its stable `code` is one of:

- `authentication_required` — the live request has no account;
- `forbidden` — the account does not own the candidate record or department;
- `not_found` — an identifier is unknown within the caller's allowed scope;
- `validation` — submitted fields are missing or invalid;
- `conflict` — a duplicate application, invalid transition, or occupied slot;
- `unavailable` — a posting or dependency is not available;
- `unknown` — an unexpected live-adapter failure.

The optional `details.field` supports field-level form messages and
`details.retryable` tells UI whether retry copy is appropriate. Loading and
empty states remain UI state; an empty adapter list is not an error.

## Current-field mapping and proposed W1 fields

The table maps the Supabase profile and posting columns to the contract.
The live adapter reads the application snapshot for candidate details.

| Existing source | Contract target | W1 treatment |
| --- | --- | --- |
| `user.id`, `email`, `name`, `year`, `resume_upload` | `CandidateProfile` | Reused through `userProfileToCandidate`. |
| `user.phone`, `location`, `education` | `CandidateProfile` extensions | Candidate-owned columns. Location and education each store the complete typed object. |
| Applicants `id` | `ApplicationRecord.id` | Reused as the application identifier. |
| `Applicants.userID`, `jobID`, `created_at` | Candidate, position, submitted time | The verified account and selected job identify one submission. |
| `profile_snapshot`, `posting_snapshot`, `answers` | Candidate, posting and answers at submission | Each answer references its posting question ID. |
| `acceptance_status`, `interview_status` | `ApplicationStage` | Decisions take precedence over scheduled and completed interviews. New pending submissions appear as Applied. |
| `Applicants.notes` | `internalNote` | Existing department-only text has no author or timestamp. |
| `Jobs.job_title`, `department_id` | `Posting.title`, `Posting.department` | Join the stable hiring department UUID to its display name. |
| `Jobs` publication fields | Status, open/close times, application URL, summary, description, questions | Existing rows start as drafts. An open posting requires a finite application window and question list. A null URL enables UTMIST submissions. |

Legacy `Pending` plus `Scheduled` maps to `interview_scheduled`; `Pending` plus
`Finished` maps to `interviewed`; accept, reject, and waitlist take precedence.
Other existing `Pending` records map to `in_review` because they are already in
the reviewer queue. New submissions enter `applied` through the adapter.

## Fixture coverage and live integration

`createFixtureRecruitmentAdapter()` returns isolated mutable state on every
call. Its synthetic data covers multiple departments, an internal waitlist,
attributed notes, open availability, and an existing booking. It supports
candidate profile edits and submissions, reviewer filtering/detail/notes/stage
transitions, and interviewer availability plus candidate booking,
rescheduling, and cancellation.

Its slot and posting times are absolute dates rather than offsets from now --
the seeded postings close on 2027-01-15 -- so tests and previews that need an
open posting or bookable availability should pin the clock through the `now`
option instead of relying on the real one.

## Candidate profiles and live postings

The server-side `createCandidatePostingAdapter` implements the four candidate
profile and posting methods of `RecruitmentAdapter`. It uses the Supabase
client bound to the request.

The [database preview](../flags.md#recruitment-preview) uses Supabase for
`/careers` openings, individual posting pages, candidate profiles, applications
and the reviewer workspace. All recruitment endpoints listed below require
`MISTMatch` in development or Preview. The bare `/apply` path redirects to
`/careers#open-positions` in every environment.

See [applications and attachments](#applications-and-attachments) for the submission and review routes.

The staff Positions list, creation and edits require the recruitment preview
in addition to Misty grants. The browser sends `X-Expected-User-Id` with
these operations. A mismatch with the current session aborts the request.

| Route | Access and behavior |
| --- | --- |
| `GET /api/recruitment/profile` | Returns the signed-in member's own candidate fields. The server derives the ID from the verified session. |
| `PATCH /api/recruitment/profile` | Accepts a nonempty subset of `name`, `phone`, `year`, `location`, and `education`. Omitting a field preserves its value. Unknown keys are rejected. |
| `GET /api/recruitment/postings` | Lists public postings in closing-time order. The opening instant is inclusive and the closing instant exclusive. |
| `GET /api/recruitment/postings/[id]` | Returns a public posting, or 404 if it is missing or outside the publication window. |
| `GET /api/recruitment/positions` | Lists open, scheduled and closed positions and their applicant counts only for departments with a current Recruitment role. |
| `POST /api/recruitment/postings` | Same-origin managers publish in a granted department. Supply `departmentId`, `title`, `summary`, `description`, `closesAt` and `applicationUrl` (null for UTMIST). Native forms can include `questions`. The database sets the opening time and returns the new ID. |
| `PATCH /api/recruitment/postings/[id]` | Posting managers update an existing job in a granted department. Accepts `title`, `description`, `summary`, `departmentId`, `status`, `opensAt`, `closesAt`, `applicationUrl`, and `questions`. Returns the existing job ID. |

Use ISO timestamps with offsets, HTTPS for external applications and an
array of questions with unique IDs, prompts, and boolean `required` flags.
An empty array represents a posting without questions. For department grants
and posting updates, use `recruitment_departments.id`. Initial IDs come from
the website's department pages. Authorized database maintainers can provision
additional hiring departments independently of public pages.

The migration preserves job IDs, questions, and existing applicant foreign
keys. A database maintainer must assign a department to an unclassified
legacy draft before a manager can edit it. The signup trigger still creates
the user's profile. Candidate writes use column grants and own-row policies.

The migration removes the website admin column and its policies on profiles,
jobs and applicants. Browser roles cannot edit jobs or read applicant rows
directly. Only the server invokes the scoped staff functions. It calls
`edit_recruitment_posting` with current
department UUIDs from the member’s Misty Recruitment roles. The function locks the job and checks ownership
and any destination department together. An inaccessible source returns 404.
Missing grants or a forbidden destination return 403. Once applications exist,
department and question changes return 409 to preserve reviewer access and
historical answers.

Deploy the [Misty grant service](../auth/Misty.md#staff-permissions) and
provision the matching keys first. Back up the target and complete the
[analytics cutover checks](../auth/Misty.md#analytics-cutover) before applying
the migration. Older versions rely on the removed column. No grants are
copied automatically.

Run the database regression against a fresh disposable PostgreSQL 15+ database
as its local administrator. It creates a synthetic baseline, applies the
migration, and checks candidate, server, former admin and anonymous access.

```sh
psql -X -d recruitment_test -f client/tests/postgres/recruitment_profiles_and_postings.sql
```

## Applications and attachments

Apply the [application migration](../../../client/supabase/migrations/20261217010000_recruitment_applications.sql)
after the profile, posting and co-op year migrations, then apply the
[review queue migration](../../../client/supabase/migrations/20261217020000_recruitment_review_queue.sql).
Apply the [application updates migration](../../../client/supabase/migrations/20261218020000_recruitment_application_updates.sql)
after the position edit migration. It adds stable posting paths, a per-position
resume requirement, and confirmation email delivery. Existing postings default
to optional, and submission checks the current requirement before saving.
Apply the [review queue title migration](../../../client/supabase/migrations/20261218030000_use_current_posting_title_in_review_queue.sql)
to show current position titles in the reviewer filter and search both current
and submitted titles. Application rows retain the title saved on submission.
Configure `RESEND_API_KEY` and
`RECRUITMENT_FROM_EMAIL` for the applicable Vercel environment and GitHub Actions
environment secrets. The sender must belong to a verified Resend domain. Preview
email tests use synthetic accounts and inboxes.
The receipt returns before delivery runs. If the provider rejects delivery,
reopening the receipt can retry it during the first 23 hours. The database
records successful sends and the provider deduplicates retries.
Use synthetic data in
a protected Preview. All routes below require MISTMatch and private,
uncached responses.

| Route under `/api/recruitment` | Behavior |
| --- | --- |
| `POST /applications` | Same-origin multipart form with JSON `application` and optional PDF `resume`. The server verifies the candidate, requires `X-Expected-User-Id` to match and validates the answers. |
| `GET /applications?posting=<id>` | Returns only the signed-in candidate’s receipt or null. The same account header is required. |
| `GET /reviews` | Department-scoped queue, filtered and sorted on the server in pages of up to 25. Responses include matching counts and omit answers, phone, notes and file contents. |
| `GET /reviews/[id]` | Department-scoped snapshot with answers and existing internal note. |
| `GET /reviews/[id]/resume` | Same department check, attachment only. A missing or inaccessible file returns 404. |
| `POST /reviews/export` | Same-origin array of up to 25 visible application IDs. Requeries the selected IDs within current grants, quotes CSV fields and neutralizes spreadsheet formulas. |

The submission RPC locks the position against edits, checks the publication
window and compares the displayed profile and role with stored values.
The database builds both snapshots. It writes the snapshots, answers and
file together. A partial unique index prevents duplicate submissions by the
same account to one position. The first insert returns 201 and a retry
returns 200 with the original receipt. Neither path returns internal notes.
Legacy rows without a snapshot stay untouched and out of the live review queue.

The separate account resume upload uses Drive and can replace a file.
An application instead stores its own PDF in `Applicants.resume_pdf`.
The route checks size, extension, MIME type and parses the PDF before
accepting an unencrypted document with at least one page.
These checks do not scan for malware. Each PDF stays with the application
until the row is deleted. Deleting the row removes the attachment in the
same transaction. No separate object, sharing link or public bucket exists.
Before a production rollout, confirm the retention period and backup expiry
with the data owner. The live review endpoints only read data.
