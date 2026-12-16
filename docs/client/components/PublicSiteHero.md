# PublicSiteHero

Use one `PublicSiteHero` from `@/shared/ui` at the top of a redesigned public
page, outside any width or padding constraints. The component renders a
labelled section with one `h1`. Pages own their data, copy and links.

| Variant | Minimum height | Use |
| --- | --- | --- |
| `standard` (default) | `clamp(24rem, 38vw, 34rem)` | Careers, Sponsors, ML Fundamentals, Projects, Events, Blog and Startups |
| `immersive` | `100svh` | Home and standalone introductions designed to fill the first screen |

Both layouts grow when the copy wraps or visitors increase text size. The
[navbar](NavBar.md) overlays the hero. [FlutedGlassBackground](FlutedGlassBackground.md)
uses viewport geometry and shares playback and reduced-motion handling with
the [footer](Footer.md). The optional `theme="f2f"` selects mint for both
surfaces without changing the layout. The default theme is blue.

```tsx
import { PillLink, PublicSiteHero } from "@/shared/ui";

<PublicSiteHero
  headingId="program-title"
  title={program.title}
  description={program.summary}
  actions={<PillLink href="#schedule" tone="dark">View schedule</PillLink>}
/>
```

Use `eyebrow` for a short line above the heading and `contentId` for a skip-link
target. The optional `aside` sits on the left on desktop and below the main copy
on narrow screens. Keep the next section's spacing on that section.

## Rollout

The frontend layout provides its [Web-Redesign](../flags.md#website-redesign)
decision through `WebRedesignProvider`. Existing pages using `HeroSection` get
the standard hero when enabled and retain their gradient heading when disabled.
The wrapper supplies half a section gap before legacy content. Startups reads
`useWebRedesign()` from `@/shared/ui/client` for its custom introduction. Pages
that already select the redesigned version on the server can render
`PublicSiteHero` directly.

## Visual references

| View | Desktop | Phone |
| --- | --- | --- |
| Standard | [Sponsors](../assets/public-site-hero/standard-desktop.webp) | [Sponsors](../assets/public-site-hero/standard-mobile.webp) |
| Immersive | [Home](../assets/public-site-hero/immersive-desktop.webp) | [Home](../assets/public-site-hero/immersive-mobile.webp) |
