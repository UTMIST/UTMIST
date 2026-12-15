# Sponsorship packages

The [Sponsors page](../../../client/src/features/public-site/pages/sponsors.tsx)
at `/sponsors` lists packages in the order they appear in
[`sponsors.json`](../../../client/src/assets/sponsors.json).

Each [package card](../../../client/src/features/public-site/components/cards/sponsor-card.tsx)
uses a `category`, a `price` string without a dollar sign, and an array of
`perks`. The lowercased category selects a modifier in the
[sponsors stylesheet](../../../client/src/styles/sponsors.css). Check the
matching styles when renaming or adding a tier.

The [contact form](../../../client/src/features/public-site/components/cards/contact-us-card.tsx)
opens a `mailto:` draft containing the email address in the subject and the
message in the body. The visitor sends it through their mail application.

For logos on the homepage, see [homepage sponsors](../components/Sponsors.md).
Changes to the package list have no effect on the logo strip or mosaic.
