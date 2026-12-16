# Root layouts

The two [route groups](../../../client/src/app/) share one Next.js process.
The group names in parentheses stay out of browser URLs.

## Scrolling

The website (including `/admin`) and the Payload editor at `/cms` both load
[overscroll.css](../../../client/src/app/overscroll.css).
The page stops at its vertical edges. In browsers that support
`overscroll-behavior-y: none`, this disables vertical bounce and glow as well
as pull-to-refresh in mobile Chrome. Horizontal gestures stay native.

Nested panels need their own setting. Use `overscroll-y-none` on menus,
modal scroll areas and lists such as the blog archive when reaching an edge
should leave the page in place. Keep ordinary form fields and suggestions at
the browser default so scrolling over them can still move the page.

## Website

[`(frontend)/layout.tsx`](../../../client/src/app/(frontend)/layout.tsx)
loads the site's global CSS, default metadata and Umami script. It evaluates
[`Web-Redesign`](../flags.md#website-redesign) on the server and passes the
result to the [navbar](../components/NavBar.md) and [footer](../components/Footer.md).
Only the legacy layout includes `ScrollToTop`. Both include the toast host.

[`HideOnEigenAI`](../components/HideOnEigenAI.md) hides the shared navigation
and footer on `/eigenai`, where the conference page provides its own.
Local development mounts Vercel Toolbar outside Production. Vercel injects
the Toolbar on eligible Preview deployments.

## Content editor

[`(payload)/layout.tsx`](../../../client/src/app/(payload)/layout.tsx)
uses Payload's root layout, styles and generated import map. Keep frontend
global CSS and components out of this route group to avoid overriding the
editor's styles.

With [CMS access](../Payload.md#availability-flag-443) disabled, middleware
rewrites CMS page requests to the [frontend 404](../NotFound.md). API calls
and CMS action submissions receive an uncached JSON 404.
