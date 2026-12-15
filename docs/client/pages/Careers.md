# Careers page

The public `/careers` route renders its introduction from the published Careers
page in **Website → Pages** and its ordered job listings from that page's
**Career Listings** relationship. Listings are resolved from published Careers
records only. Applicant profiles, submissions, and recruitment data remain in
the existing recruitment system.

## Layout rollout

`Web-Redesign` controls the page layout independently of `CMS-Access`. With
`Web-Redesign` off, `/careers` keeps the legacy static Careers page and does not
read Payload. With it on, the redesigned page is rendered and `CMS-Access`
selects its content source as described below. The redesigned hero reuses the
shared fluted-glass backdrop, playback control, and reduced-motion behavior.

## Source selection

| Environment | `CMS-Access` Off | `CMS-Access` On |
| --- | --- | --- |
| Standalone local development | Static introduction and `src/assets/careers.json` | Published Careers page and linked published Careers |
| Protected Vercel Preview | Static introduction and `src/assets/careers.json` | Published Careers page and linked published Careers |
| Production, Vercel Development, tests, standalone production | Static content | Static content |

The shared reader selects the source. When CMS is selected, missing,
unavailable, or invalid published content fails explicitly instead of silently
falling back to static data. Saving a draft does not replace the published page
or job; publish the page and each job to make the changes public.

The seed creates Careers records from the current static listings and relates
them to a newly seeded Careers page. It can update the default introduction and
backfill the ordered relationship only on an existing, published page that
still matches the original seed introduction and has exactly one published
version matching that legacy seed. Timestamp equality is not used as evidence
that a page is untouched. Drafts, edited pages, and existing selections are
preserved. Editors can manage the introduction and relationship in
**Website → Pages → Careers** and individual roles in **Careers**.

## Listing behavior

The page shows open roles first and includes closed roles in a separate
section. A role is open when its optional opening date has arrived and its
optional closing date has not passed; dates are interpreted as UTC calendar
dates. Roles without either date remain open. Each listing shows its title,
department, optional division and description.

**Apply Now** opens the role's configured HTTP(S) application URL in a new tab
using the shared pill-link CTA. It does not create an applicant profile or
submission in Payload. If there are no open roles, the page displays a
check-back message; any closed roles remain visible below it. With no listings,
the closed section is omitted.

The redesigned page also presents the team introduction and department
directory, a general-member registration callout, a recruitment timeline, and a
native FAQ disclosure. Department destinations, the registration destination,
recruitment roles and application steps, and FAQ copy are explicitly marked
`TBD` until approved; placeholder destinations are not clickable. Applicant
profiles and submissions are not collected on this route.

## Accessibility and presentation

The page uses semantic sections, a labeled hero, descriptive photo alternatives,
and native links. Apply links have role-specific accessible names and use
`noopener noreferrer` when opening a new tab. The Careers stylesheet adapts the
photo layout, department grid, position rows, and recruitment timeline for
desktop and mobile widths, and respects reduced-motion preferences.

## Update the static listings

Edit [careers.json](../../../client/src/assets/careers.json) for the legacy page and static fallback.
Keep each role’s title, department, optional division and application link current.
Remove closed roles from the static list. See the [candidate flow](../recruitment/CandidateApplication.md) for application intake.
