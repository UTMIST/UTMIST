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

[DatabaseReviews](../../../client/src/features/recruitment/components/reviewer/DatabaseReviews.tsx)
binds the UI to the signed-in account. The server checks current Misty
Recruitment grants for every list, detail, CSV and PDF request.
The `posting` parameter uses the position’s public path to filter rows. The server ignores reviewer
and department parameters when determining access. Switching accounts
clears loaded data. Failed requests never load sample records.

## Applications

- `ApplicantsPageClient` loads the granted queue. Filter by department,
  posting, stage, candidate name or email, program, year and resume presence.
  Select **Apply filters** to load the first page of results. The server
  returns up to 25 applications per page and counts across all matches.
  The position count includes submissions with a saved snapshot for the current
  department. It links to the corresponding filtered queue.
- `ReviewerTable` groups applications by stage. Each group sorts by submission
  time, oldest first by default. The live list shows read-only status.
- `ApplicantProfileClient` and `ReviewerDetailPanel` open the saved profile,
  posting, answers, resume and any existing internal note. Downloading the
  PDF requires a fresh department check. It has no public file URL and downloads
  as `First_Last_resume.pdf`, using the applicant's saved name.
- `ExportApplications` sends the current page’s IDs in visible order. The server
  rechecks access and exports the intersection of the requested IDs and
  authorized rows. The CSV includes name, email, department, position, UTC
  submission time, resume presence, status and internal notes. It excludes
  answers and file contents.

The in-memory adapter remains available to isolated tests for attributed
notes, stage transitions and interview scheduling. These actions have no
live write endpoint in this flow.

## Positions

`/applicants/positions` opens `DatabasePositions`. A current department
Recruitment role is required. Signed-out visitors
go to `/auth`. While access is being checked, the Positions content shows only
a loading message. A signed-in visitor without verified access sees the public
site navigation and footer. The footer stays at the bottom of the viewport
when the page content is short.

The Applications and Positions loading views stay in place until their initial requests return.
The API checks the account and grants again. A denial removes the workspace.
The Open and Closed tabs show up to 25 matching positions per page with
numbered page controls shared with Applications. The positions request supplies the
authorized list for client-side filtering, sorting, and pagination. Counts
include all matching positions, and changing tabs, filters, or sorting returns
to page one.

The Applications and Positions links share a navigation component so the
active pill can slide between views. Both routes show an access-loading
indicator while the server checks department grants. Applicant
detail uses the **Back to applicants** link. Both list views share the sidebar, summary cards,
and heading spacing through `ReviewerWorkspace`. Both lists can hide the sidebar
without resetting filters. On Applications, **More filters** contains the year,
program and résumé filters and shows how many are active. The desktop toggle
and divider sit on the sidebar edge, and the content snaps to its new width
when toggled. The mobile toggle stays in the toolbar. Misty appears beside the
last desktop summary card. Applications uses `misty-crescent.png` and Positions
uses `misty-star.png`, both in `client/public/recruitment/misty/`.

`ReviewerTableGroup` aligns group headings, row spacing, and links. On narrow
screens, application cards put the submission time and résumé status above
the status and review link. Position cards group the status selector, close
date, and posting controls in a footer. The status selector and date stack on
the narrowest screens. The Positions table filters by department, position, status, applicant
presence, and close date. The eye icon opens the candidate page for an open
posting.

The server rechecks department roles on each request. Only authorized
departments appear, including those with no postings. Each role permits
viewing applicant counts, creating positions and updating deadlines and
status. Use **Edit** on a position to update its title, summary, description,
and existing external link or UTMIST questions and resume requirement. Questions
lock as soon as an application arrives. Drafts are excluded.

Positions are split into **Open** and **Closed** tabs. Positions with upcoming
deadlines appear in the **Open** table. Use **Scheduled to close** to filter
for those due within 30 days. Future openings have their own section on the
Open tab. Choose **Closed** or **Open** in the Status column to
move the posting to the other tab after the server confirms the change. The
selected tab stays in place. Extend an expired due date before reopening.

The **New Position** form uses the shared input and pill button styles. The
[Switch](../components/Switch.md) changes the application form method. Its fields
stack on mobile, and the title and department sit side by side on wider
screens. Enter a summary, description, and closing date.
New postings default to **Apply on UTMIST**. Choose whether the PDF resume is optional
or required. Add up to 20 questions
and mark each required or optional. Turn on **Use an external application
form** to enter a required HTTPS URL. The candidate page then shows an
**Apply externally** button. Creation publishes the position immediately. Deadlines use
the end of the selected UTC day. Extend an expired deadline before reopening.
Switching accounts clears rows and unsaved changes. After a write the client
fetches saved values and current permissions. If
the refresh fails, reload the list without resubmitting the form.

## Visual reference

The [desktop](../assets/recruitment/reviewer-desktop.png) and
[mobile](../assets/recruitment/reviewer-mobile.png) design references show the
reviewer layout before typography was aligned with the shared site styles.

The queue uses [the Figma reviewer dashboard](https://www.figma.com/design/NO6Ltgze2CTZucVxSdBwVf/utmist-website?node-id=336-713) for its lavender sidebar, summary cards, stage-grouped tables, pill actions, Instrument Sans typography, and Misty artwork. The sidebar stacks above results on smaller screens. Rows stack into cards on narrow screens. Stage tables and their counts reflect the rows on the current page. Applicant detail uses the same typography and card treatment, showing the submitted profile alongside answers. Shared palette tokens live in `components/recruitment-theme.ts`.

The live queue uses the **Total applications**, **Interview**, and **Accepted**
counts returned by the `recruitment_review_page` database function. The function
counts all matching, department-scoped applications before limiting the page to
25 rows. The total becomes **Matching applications** when filters apply.
Loading and failed requests show a dash. The Interview count covers applications
in the scheduled and completed interview stages.

The queue, detail, and export database reads normalize legacy statuses without
editing saved applications. Decisions are matched without regard to case.
**Finished** maps to a completed interview, and **Not Scheduled** maps to
pending. Unknown decisions and interview statuses are treated as unset and
pending respectively.

The frontend layout supplies the shared navbar. The queue uses the public
site's Instrument Sans, section headings, and muted text for secondary
information. The resume link points to the guarded download route. The sidebar
and table use only available fields.
