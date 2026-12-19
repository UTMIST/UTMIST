# Careers page

The redesigned `/careers` route can read its introduction and FAQ from the published
Careers page in **Website → Pages** and its ordered job listings from that page's
**Career Listings** relationship. Listings are resolved from published Careers
records only. Applicant profiles, submissions, and recruitment data remain in
the existing recruitment system.

## Layout rollout

Outside the database preview, `Web-Redesign` controls the layout. With
`Web-Redesign` off, `/careers` keeps the legacy static Careers page and does not
read Payload. With it on, the redesigned page is rendered and `CMS-Access`
selects its content source as described below. The introduction uses the standard
[PublicSiteHero](../components/PublicSiteHero.md) with the shared glass backdrop
and an **Explore open positions** link to the listings.

## Database preview

In development and protected Preview, `MISTMatch` enables the redesigned
Careers layout independently of `Web-Redesign`. Open Positions lists the open
Supabase postings with their deadlines in Toronto time. Each listing opens its
own `/apply/<department>/<job-name>` page in the same tab. The bare `/apply`
route redirects to Open Positions. A failed read displays an error.
CMS and bundled jobs stay out of that list. The introduction and FAQ still
follow the source selection below.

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
preserved. Editors can manage the introduction, FAQ, and relationship in
**Website → Pages → Careers** and individual roles in **Careers**.

## Listing behavior

The page shows open roles first and includes closed roles in a separate
section. A role is open when its optional opening date has arrived and its
optional closing date has not passed; dates are interpreted as UTC calendar
dates. Roles without either date remain open. Each listing shows its title,
department name, optional division and up to two lines of summary. Longer
summaries end with an ellipsis on the card.

The redesigned page lists every open role under **Open Positions**. The bar
above the cards holds department and position filters and a sort menu for title
or due date when deadlines are available. **Due date (ascending)** shows the nearest deadline
first. **Due date (descending)** shows the farthest deadline first. Both put
undated roles last. Database postings default to ascending due date. CMS and
bundled listings start in their configured order.

For CMS and static listings, **Apply now** for open roles and **View form** for
closed roles open the configured HTTP(S) application URL in a new tab using the
shared `PillLink`.
Following the link does not create an applicant profile or
submission in Payload. If there are no open roles, the page displays a
check-back message; any closed roles remain visible below it. With no listings,
the closed section is omitted.

## Departments, timeline and FAQ

[`careers-content.ts`](../../../client/src/features/careers/lib/careers-content.ts)
defines department descriptions, icons, optional destinations, typical hiring
periods, application steps, and default questions. A department only shows
**Learn more** when it has a related page. The general-membership note uses the
same Discord link as the footer from **Website → Site settings → Social links**.
Publish an entry labeled **Discord** to set its destination when the CMS
source is enabled. Careers uses the shared defaults outside the CMS rollout
and omits the link if published settings leave out Discord. The timeline gives
general guidance and does not determine whether a role is open.

Nonempty published FAQ entries replace the default set in order. The static
page and published pages without questions use the default set. The shared
[Disclosure](../components/Disclosure.md) starts each answer collapsed.
Opening another answer closes the previous one.

## Accessibility and presentation

[`CommunityPhotos`](../../../client/src/features/careers/components/community-photos.tsx)
loops the team photos below the hero. Its pause control is independent of the
shared glass background control. Reduced motion shows a static photo grid and
the final [statistics](../components/Statistics.md) immediately.
Apply links have role-specific accessible names and use
`noopener noreferrer` when opening a new tab. The Careers stylesheet adapts the
photo layout, department grid, position rows, and recruitment timeline for
desktop and mobile widths, and respects reduced-motion preferences.

See the [desktop](../assets/careers/desktop.webp) and
[mobile](../assets/careers/mobile.webp) layouts with the static listings.

## Update the static listings

Edit [careers.json](../../../client/src/assets/careers.json) for the legacy page and static fallback.
Keep each role’s title, department, optional division and application link current.
Remove closed roles from the static list. See the [candidate flow](../recruitment/CandidateApplication.md) for application intake.
