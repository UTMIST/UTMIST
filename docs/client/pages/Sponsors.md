# Sponsors page

`/sponsors` renders the existing tiers and contact form with `Web-Redesign`
Off. Turning it On shows the new layout with customizable benefits
and an email CTA.

The primary links use Home's shared pill buttons. The hero
uses Home's font and type scale for its title and subheading. Both hero
backgrounds use viewport scaling to keep the blue glass ribs the same width.
The introduction, network, and customization headings use Home's shared
`ui-section-heading` style; intro and network descriptions use `ui-section-copy`.
Contact uses those same heading and description styles, including the displayed email.
Benefit pills use Home's benefit-description size and line height (16px and
relaxed) while retaining their medium weight at every screen size.
The desktop grid places up to 11 sponsors across eight columns and three rows.
A fourth decorative row fades out. Smaller screens use three or five columns.
An empty roster hides the entire sponsor network section.

Sponsor tiles share Home's rounded white cards, indigo borders and soft shadows.
Each logo fits inside a square frame 80% of the tile width, with its aspect
ratio preserved. Only linked tiles lift on hover and keyboard focus.
The content below the hero fades in on scroll, and the grid reveals its
squares diagonally.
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

Publishing validates the content required by both layouts. Incomplete drafts
can be saved. The Sponsors record must retain `sponsors` as its slug and template.

| Content | Publication requirement / empty behavior |
| --- | --- |
| Introduction and contact | Non-empty heading and description; valid contact email |
| Redesign hero and button labels | Non-empty text |
| Customization | Non-empty section heading, at least one named group and one non-empty benefit per group |
| Legacy packages | At least one named package with a nonnegative price; benefits optional |
| Partners and network | Up to 11 selections; network copy required when partners are selected; no published partners hides the network |
| Additional partnership panel | Optional; no related links hides the entire panel; links require valid destinations, labels and the panel's headings/description |
| Partner website/logo/alt | All three are optional. Tiles without a website use the partner name as the image description. Linked logos default to the partner name when alt text is empty. |
| Metadata | Optional SEO fields |

Public readers apply the same content rules for their respective layouts.
Invalid required published content produces an explicit error rather than a
silent static fallback. Each sponsor link is named for its partner even when
multiple partners share the same logo.

- **Introduction** holds the partnership heading and description.
- **Sponsors redesign** groups the editable content into collapsible panels.
  - **Hero and Sponsor Us button** holds the hero heading and description and
    the button label below the partnership introduction.
  - **Sponsor network** holds the copy above the logo grid. Select the logos
    through **Partners** on the same record.
  - **Customize your sponsorship** holds the heading and ordered benefit groups.
  - **Additional partnership options and related links** holds the partnership
    copy and the links under “Learn more about UTMIST.”
    The entire panel is hidden when there are no related links; its headings and
    description are only required by the reader when links exist.
  - **Contact** holds the closing copy, partnerships email and email button label.
    The heading, description and email also control the legacy contact form.
- **Partners** selects organizations in display order. Publish each Partner and
  its linked Media record before publishing the page. The Partner supplies the
  name and website. Media supplies the logo source and alt text. The `SponsorLogo` component
  shows the published partner name when the image is missing, unpublished,
  unsupported, or fails to load. The website link stays available. Draft partners are omitted. Multiple placements can reuse one logo. The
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
