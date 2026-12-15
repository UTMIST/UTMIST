# FlutedGlassBackground

`FlutedGlassBackground`, exported from `@/shared/ui`, is the shared animated
backdrop used by the redesigned homepage hero and footer. It owns the WebGL
canvas, the existing `/home-redesign/hero-background.webp` fallback, renderer
lifecycle, reduced-motion behavior and the optional pause control.

The renderer lives under `shared/lib` and draws the same fixed fluted-glass ribs,
three ambient light bands, grain and pointer response for every surface. Its
optional `accentColor` becomes the shader's primary light colour and also tints
the WebP fallback. The homepage uses the original blue shader values. The
site footer uses the same backdrop and tints it with the page's hero colour.

`showMotionToggle` adds the accessible pause/resume `IconButton` to the homepage
hero and redesigned footer. Either button changes playback for both backgrounds,
and the setting persists during navigation. Each button is visible when its canvas
is ready. The browser's `prefers-reduced-motion` preference makes both surfaces
start paused. Visitors can choose to play them. Both surfaces stop animating when
offscreen or hidden.
GPU resources, observers and document listeners are released on unmount or
when an accent change recreates the renderer.

`geometryScale="viewport"` makes a short surface render as a crop of the
viewport-height hero coordinate system. The footer uses this mode so each glass
band keeps the header's on-screen width and a given mouse movement displaces
the light by the same distance on both surfaces. Home and Sponsors heroes also
use viewport scaling so the ribs keep the same width despite different hero heights.
