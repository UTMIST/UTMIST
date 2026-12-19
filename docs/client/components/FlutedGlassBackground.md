# FlutedGlassBackground

`FlutedGlassBackground`, exported from `@/shared/ui`, is the shared animated
backdrop used by [PublicSiteHero](PublicSiteHero.md), the redesigned footer, and
the redesigned navbar on pages without a hero. It owns the WebGL canvas, the
static WebP fallback, renderer lifecycle, reduced-motion behavior and the
optional pause control.

The fallback shows until the canvas is ready, and stays when WebGL is
unavailable or the context is lost. `fallbackSrc` and `fallbackMobileSrc` pick
the desktop and below-768px images, defaulting to
`/redesign/backgrounds/fluted-background.webp` and its `-mobile` variant. The
footer and navbar pass the `footer-background` pair. With `priority`, the
fallback loads eagerly at high fetch priority instead of through a preload link,
so phones download only the mobile image.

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
viewport-height hero coordinate system. The height is measured in `svh`, so
mobile browser toolbars do not resize the ribs, and is scaled to 0.7 below
768px. Both hero variants, the footer, and the
redesigned navbar use this mode to keep the glass ribs at the same
width and make pointer movement
displace the light by the same distance. Standalone backgrounds default to
`surface` scale.
