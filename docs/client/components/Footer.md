# Footer

`Footer` is a server-safe primitive exported from `@/shared/ui`. Its
`variant="redesign"` renders the same Figma-derived composition across the
shared public-site shell: the white UTMIST wordmark
and club tagline on the left, social destinations on the right, and the
shared animated fluted-glass backdrop. The desktop frame is 329px tall and the content is
bounded to the Figma frame's 1440px width. Below 768px the same content stacks;
below 360px the social links use two rows.

The footer follows the current hero's `data-hero-theme`. Neutral heroes use
charcoal, AI Squared uses violet, and the Foundations to Frontiers theme uses
mint. The homepage and pages without a themed hero use the homepage's blue
backdrop. The theme applies to both the animation and its static image.
The optional `accentColor` prop overrides the page theme for a standalone footer.

The social marks have a common 20px artwork height and preserve their
brand proportions. Each link has a 44px target, a visible keyboard focus
outline, an accessible name, and `rel="noopener noreferrer"`.

Both variants receive social links from the frontend layout. In standalone
development and protected Preview with **CMS-Access** enabled, edit **Website →
Site settings → Social links** and publish to update the links and their order.
An empty published list hides the social group. Drafts stay private. The shared
[content reader](../ContentReader.md) uses the bundled defaults when the CMS
source is off, including in Production.

Fresh seeds include Discord and Medium alongside the other default links.
Existing Site settings retain their saved links. Add any missing destinations
in Payload and publish before enabling the CMS source.

`SiteFooter`, exported from `@/shared/ui/client`, receives the redesign
decision from the frontend shell. The shell wraps it in `HideOnEigenAI`
because EigenAI supplies its own event navigation and footer.

The frontend layout renders `ScrollToTop` only when `Web-Redesign` is off.
The button supports keyboard activation and scrolls instantly when the visitor
prefers reduced motion.

Tests cover flag selection, the EigenAI chrome boundary and scroll behavior.
Visual layout and focus outlines are verified in the browser.
