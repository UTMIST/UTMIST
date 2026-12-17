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

The candidate and reviewer previews use the in-memory `RecruitmentAdapter`.
The [live adapter](#candidate-profiles-and-live-postings) implements only the
candidate profile and posting methods. Feature flags never grant access to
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
Application records and reviewer data follow the downstream W1 tasks.

| Existing source | Contract target | W1 treatment |
| --- | --- | --- |
| `user.id`, `email`, `name`, `year`, `resume_upload` | `CandidateProfile` | Reused through `userProfileToCandidate`; Platform sign-off is required before candidate profile persistence. |
| `user.phone`, `location`, `education` | `CandidateProfile` extensions | Candidate-owned columns. Location and education each store the complete typed object. |
| Applicants `id` | `ApplicationRecord.id` | Reused as the application identifier. |
| Applicants `role` | `Posting.title` via posting relation | Replace the copied label with a `postingId` relationship. |
| Applicants `questions[]` | `ApplicationAnswer[]` | Add stable question IDs from the posting. |
| Applicants `applicationStatus` + `interviewStatus` | `ApplicationStage` | Normalize with `legacyStatusesToApplicationStage`; do not store a second workflow model. |
| Applicants `notes` | `ReviewerNote[]` | Replace the unattributed blob with notes carrying author and timestamps. No score or rubric. |
| Applicants candidate/job links and timestamps | `candidateId`, `postingId`, `submittedAt`, `updatedAt` | Required W1 relationships/metadata where missing. |
| `Jobs.job_title`, `department_id` | `Posting.title`, `Posting.department` | Join the stable hiring department UUID to its display name. |
| `Jobs` publication fields | Status, open/close times, application URL, summary, description, questions | Existing rows start as drafts. An open posting requires a complete destination, finite application window, and question list. |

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
`/careers` openings, `/apply` profiles and postings, and `/applicants/positions`.
All recruitment endpoints listed below require `MISTMatch` in development
or Preview. With only `Web-Redesign` enabled, `/apply` shows a sample.
With both flags off or in production, `/apply` shows the legacy form.

Application persistence and the end-to-end UI switch are tracked in
[#380](https://github.com/UTMIST/UTMIST/issues/380)
and [#298](https://github.com/UTMIST/UTMIST/issues/298).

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
| `POST /api/recruitment/postings` | Same-origin managers publish in a granted department. Supply `departmentId`, `title`, `summary`, `description`, `closesAt` and `applicationUrl`. The database sets the opening time and returns the new ID. |
| `PATCH /api/recruitment/postings/[id]` | Posting managers update an existing job in a granted department. Accepts `title`, `description`, `summary`, `departmentId`, `status`, `opensAt`, `closesAt`, `applicationUrl`, and `questions`. Returns the existing job ID. |

Use ISO timestamps with offsets, a configured HTTPS application URL, and an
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
