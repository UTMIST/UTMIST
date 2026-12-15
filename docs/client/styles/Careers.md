# Careers page styles

`src/styles/careers.css` styles the public `/careers` route. The page uses a
branded image-backed hero, responsive community-photo strip, two-column team
introduction, gradient department card headers with white copy panels, open and
closed position rows, a general-member callout, recruitment timeline, and FAQ
disclosure. Unconfirmed destination and content placeholders are non-clickable
and visibly marked `TBD`.

When `Web-Redesign` is off, `src/styles/careers-legacy.css` scopes the retained
static Careers presentation to its route.

The hero, page sections, links, and cards reflow for mobile widths. Position
links remain keyboard-accessible and use visible focus outlines; hover motion
is disabled when the user requests reduced motion. Colors use the shared
design tokens and gradient variables. The redesigned hero uses the shared
`FlutedGlassBackground` component and its playback/reduced-motion controls.

Check narrow screens with a long title and with the optional division hidden.
See [updating the listings](../pages/Careers.md#update-the-static-listings).
