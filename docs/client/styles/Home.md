# Homepage styles

[`Web-Redesign`](../flags.md#website-redesign) selects the homepage layout.
Check the active variant before changing styles. The [page guide](../pages/Home.md)
covers the intended section order, typography, artwork and responsive behaviour.

## Redesigned homepage

[`home-redesign.tsx`](../../../client/src/features/public-site/pages/home-redesign.tsx)
uses shared UI primitives and Tailwind for section layout.
[`home-redesign.css`](../../../client/src/features/public-site/styles/home-redesign.css)
defines the homepage palette under `.home-redesign`, typography, artwork,
responsive rules and motion states. Reuse the [site tokens](../../../client/src/app/globals.css)
and the existing `home-body`, `home-meta` and `home-card-heading` type styles.

| If you are changing | Check alongside the stylesheet |
| --- | --- |
| Hero or footer background | [Fluted glass renderer and fallback](../components/FlutedGlassBackground.md) |
| Statistics and cropping at the mission section | [Impact tiles](../components/HomeImpactTiles.md) |
| Sponsor tiles and logo bounds | [Logo assets](../assets/SponsorLogos.md) |
| Event artwork and card links | [Home event card](../components/HomeEventCard.md) |
| Reveal timing and reduced motion | [Scroll effects](../components/HomeScrollEffects.md) |

## Legacy homepage

[`home-legacy.tsx`](../../../client/src/features/public-site/pages/home-legacy.tsx)
and its components use [`home.css`](../../../client/src/styles/home.css).
The selectors below locate each section.

| Section | Selectors and related components |
| --- | --- |
| Introduction and actions | `.cta-container`, `.cta-buttons`, `.cta-logo` and the shared `Button` |
| [Sponsor strip](../components/Sponsors.md) | `.sponsors-mask`, `.sponsors-carousel`, `.sponsors-logo` |
| [Statistics](../components/Statistics.md) | `.stats-grid`, `.stat-item`, `.stat-number`, `.stat-description` |
| [Introduction and mission cards](../components/cards/HeroCard.md) | `.hero-container`, `.hero-card-*`, `.hero-line` |
| [Events](../components/cards/EventsCard.md) | `.events-section`, `.event-card-*` |
| [FAQ](../components/Faq.md) | Separate [`faq.css`](../../../client/src/styles/faq.css) |

## Review a change

Preview both layouts at narrow and wide widths. Check long headings, keyboard
focus, scrolling and reduced motion. The [navbar](NavBar.md) and [footer](Footer.md)
are shared across routes. Check another page when changing their styles.
