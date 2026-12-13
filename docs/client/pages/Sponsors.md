# Sponsors page

`/sponsors` renders the existing tiers and contact form with `Web-Redesign`
Off. Turning it On shows the new layout with customizable benefits
and an email CTA.

The primary links use Home's shared pill buttons. The content below the hero
fades in on scroll, and the sponsor grid reveals its squares diagonally.
Linked tiles lift on hover and keyboard focus, matching Home's sponsor cards.
A short roster uses one desktop logo row followed by a decorative row that
fades out. An empty roster hides the entire sponsor network section.
Activating **Sponsor Us** moves focus to Contact so Tab reaches **Send an email**.
Reduced-motion preferences show the content immediately. See
[public page scroll effects](../components/HomeScrollEffects.md).

The redesigned layout uses the checked-in copy by default. With `CMS-Access`
On in standalone development or Vercel Preview, it reads the published Sponsors
page and its relationships from Payload. Missing or invalid required page
content shows the app's error state. With `Web-Redesign` Off, the legacy page
reads the introduction and sponsorship packages from Payload when CMS access is
enabled, including the contact heading, description and email; otherwise it
uses the checked-in content and contact destination.

Edit content under **Website → Pages → Sponsors**.

- **Introduction** holds the partnership heading and description.
- **Sponsors redesign** groups the editable content into collapsible panels.
  - **Hero and Sponsor Us button** holds the hero heading and description and
    the button label below the partnership introduction.
  - **Sponsor network** holds the copy above the logo grid. Select the logos
    through **Partners** on the same record.
  - **Customize your sponsorship** holds the heading and ordered benefit groups.
  - **Additional partnership options and related links** holds the partnership
    copy and the links under “Learn more about UTMIST.”
  - **Contact** holds the closing copy, partnerships email and email button label.
    The heading, description and email also control the legacy contact form.
- **Partners** selects organizations in display order. Publish each Partner and
  its linked Media record before publishing the page. The Partner supplies the
  name and website. Media supplies the logo source and alt text. A missing,
  unpublished, or unsupported image uses the published partner name in its
  place. Draft partners are omitted. Multiple placements can reuse one logo. The
  **Show on Home** checkbox controls only the separately managed Home listing.
- **Sponsorship packages** retains the existing priced tiers.
- **Metadata** remains available for SEO. Unused shared fields such as FAQ,
  featured content, listings, and people are hidden on the Sponsors editor.

The [legacy package cards](../../../client/src/features/public-site/components/cards/sponsor-card.tsx)
read packages from [`sponsors.json`](../../../client/src/assets/sponsors.json).
Each package uses a `category`, a `price` string without a dollar sign, and an
array of `perks`. The lowercased category selects a modifier in the
[legacy sponsors stylesheet](../../../client/src/styles/sponsors.css).
The legacy [contact form](../../../client/src/features/public-site/components/cards/contact-us-card.tsx)
opens a `mailto:` draft containing the email address in the subject and the
message in the body. Homepage logos are managed separately; see
[homepage sponsors](../components/Sponsors.md).

The Sponsors migration fills the new fields on existing Sponsors records and
their versions while preserving earlier copy, packages, relationships, and
publication status. On a fresh database, the public-content seed supplies the
same new fields. Select the confirmed sponsor roster in Payload before rollout.
The static redesign uses the first 11 entries of the shared `sponsors.json`
roster. CMS-backed Sponsors placements
are managed independently through the Sponsors page's Partners list. Editors can
select up to 11 partners; the page displays at most the first 11 published
partners in the selected order.

For Preview verification, confirm the legacy experience with `Web-Redesign`
Off, the static redesign with only `Web-Redesign` On, and the published CMS
experience with both flags On. Check that a newer draft stays private. Use
Tab to reach sponsor links and the email CTA on desktop and mobile.

[Re-design](https://www.figma.com/design/NO6Ltgze2CTZucVxSdBwVf/utmist-website?node-id=529-617) ·
[Payload setup](../Payload.md) ·
[Content reader](../ContentReader.md)
