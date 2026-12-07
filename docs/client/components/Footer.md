# Footer

`Footer` is a server-safe primitive exported from `@/shared/ui`. Its
`variant="redesign"` renders the same Figma-derived composition across the
shared public-site shell: the white UTMIST wordmark
and club tagline on the left, six social destinations on the right, and the
shared animated fluted-glass backdrop. The desktop frame is 329px tall and the content is
bounded to the Figma frame's 1440px width. Below 768px the same content stacks;
below 360px the social links use two rows.

The optional `accentColor` prop sets `--footer-accent` and the shared WebGL
shader's primary light colour. Its WebP fallback uses the same tint. Social links retain
44px targets, visible keyboard focus, external URLs, accessible labels and
`noopener noreferrer`.

`SiteFooter`, exported from `@/shared/ui/client`, receives the existing
`Web-Redesign` decision from the frontend layout. It selects the redesigned
variant only when that flag is enabled and otherwise preserves the legacy
footer. The layout wraps it in `HideOnEigenAI`, because EigenAI retains its own
matching event navigation and footer. Shared routes use the same default blue
fluted-glass treatment; page components do not fork the footer markup.

`ScrollToTop` uses the same flag/path decision for its standard `IconButton` and
retains the legacy appearance elsewhere. Both versions support keyboard
activation and request instant scrolling when reduced motion is enabled.

Tests cover flag selection, the EigenAI chrome boundary and scroll behavior.
Visual layout and focus outlines are verified in the browser.
