# FlutedGlassBackground

`FlutedGlassBackground`, exported from `@/shared/ui`, is the shared animated
backdrop used by [PublicSiteHero](PublicSiteHero.md), the redesigned footer, and
the redesigned navbar on pages without a hero. It owns the WebGL canvas, the existing
`/home-redesign/hero-background.webp` fallback, renderer
lifecycle, reduced-motion behavior and the optional pause control.

The renderer lives under `shared/lib` and draws the same fixed fluted-glass ribs,
three ambient light bands, grain and pointer response for every surface. Its
optional `accentColor` becomes the shader's primary light colour and also tints
the WebP fallback. The homepage uses the original blue shader values. The
site footer uses the same backdrop and tints it with the page's hero colour.

`showMotionToggle` adds the accessible pause/resume `IconButton` to the shared
hero and redesigned footer. Either button changes playback for all shared backgrounds,
and the setting persists during navigation. Each button is visible when its canvas
is ready. The browser's `prefers-reduced-motion` preference makes every surface
start paused. Visitors can play the hero and footer with either control. The
navbar keeps honoring reduced motion even when playback is resumed elsewhere.
All surfaces stop animating when
offscreen or hidden.
GPU resources, observers and document listeners are released on unmount or
when an accent change recreates the renderer.

`geometryScale="viewport"` makes a short surface render as a crop of the
viewport-height hero coordinate system. Both hero variants, the footer, and the
redesigned navbar use this mode to keep the glass ribs at the same
width and make pointer movement
displace the light by the same distance. Standalone backgrounds default to
`surface` scale.
