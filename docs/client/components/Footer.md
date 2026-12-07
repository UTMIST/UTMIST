# Footer

`Footer` is a server-safe primitive exported from `@/shared/ui`. Its
`variant="redesign"` renders the same Figma-derived composition across the
shared public-site shell: the white UTMIST wordmark
and club tagline on the left, six social destinations on the right, and the
shared animated fluted-glass backdrop. The desktop frame is 329px tall and the content is
bounded to the Figma frame's 1440px width. Below 768px the same content stacks;
below 360px the social links use two rows.

The footer follows the current hero's `data-hero-theme`. Neutral heroes use
charcoal, AI Squared uses violet, and the Foundations to Frontiers theme uses
mint. The homepage and pages without a themed hero use the homepage's blue
backdrop. The theme applies to both the animation and its static image.
The optional `accentColor` prop overrides the page theme for a standalone footer.

The six social marks have a common 20px artwork height and preserve their
brand proportions. Each link has a 44px target, a visible keyboard focus
outline, an accessible name, and `rel="noopener noreferrer"`.

`SiteFooter`, exported from `@/shared/ui/client`, receives the existing
`Web-Redesign` decision from the frontend layout. It selects the redesigned
variant only when that flag is enabled and otherwise preserves the legacy
footer. The layout wraps it in `HideOnEigenAI` because EigenAI supplies its own
event navigation and footer.

`ScrollToTop` uses the same flag/path decision for its standard `IconButton` and
retains the legacy appearance elsewhere. Both versions support keyboard
activation and request instant scrolling when reduced motion is enabled.

Tests cover flag selection, the EigenAI chrome boundary and scroll behavior.
Visual layout and focus outlines are verified in the browser.
