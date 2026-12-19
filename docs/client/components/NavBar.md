# Navbar

`Navbar`, exported from `@/shared/ui/client`, selects the legacy or redesigned
navigation through its `redesignEnabled` prop. The frontend layout supplies the
server-evaluated `Web-Redesign` decision. The EigenAI route family has its own
navigation. Login links to `/auth`; signed-in visitors see Profile instead.

The frontend `SiteFrame` uses the current pathname to apply the redesigned
navbar and footer on Careers, Apply and Applicants when the `MISTMatch`
[preview](../flags.md#recruitment-preview) is enabled. Navigating away restores
the site-wide layout. The reviewer workspace renders its Applications and
Positions links below the navbar.

```tsx
import { Navbar } from "@/shared/ui/client";

<Navbar redesignEnabled={redesignEnabled} />
```

## Redesigned navigation

The redesigned navbar overlays any [PublicSiteHero](PublicSiteHero.md) and
keeps that placement while the Home or Sponsors hero is loading. The frontend
root provides the same positioning reference on both pages. A page without a
hero uses an in-flow header with the [fluted-glass backdrop](FlutedGlassBackground.md)
cropped to the navbar height. The navbar stays still when the browser requests
reduced motion. Equal outer grid columns keep desktop links centered between
the logo and account action. The shared
[ContentContainer](ContentContainer.md) aligns it with homepage section gutters.
Below the desktop breakpoint, a shared dark-tone `IconButton`
opens a scrollable disclosure; Login/Profile remains inside that disclosure.
Login/Profile matches the navigation labels' responsive type size and letter
spacing, and its desktop height includes the pill's two 1px borders.

The desktop pill, Login/Profile button, mobile disclosure, and dropdown borders
derive `--nav-edge` from the shared neutral `--gray1` token. The outlines stay
gray independently of the page's accent color. EigenAI supplies its own
navigation and palette.

The redesigned navbar keeps the full 44px target while insetting the hover
fill by 5px at the top and bottom. An open submenu keeps its trigger highlighted
and its chevron pointed up. Keyboard focus has a separate inset outline.
A dot marks the link whose destination matches the current pathname, including
links inside open submenus. That link uses `aria-current="page"`. The About
fragment does not mark the homepage as current.

Events and its chevron are one link to `/events`. Hover, keyboard focus, or
ArrowDown reveals EigenAI. On touch, the first tap reveals the submenu and the
next follows Events. Programs uses a shared `Button` to reveal MISTic R&D and Foundations to Frontiers.
Only one submenu opens at a time. Inside the navbar, Escape closes the submenu
and returns focus to its trigger, or closes the main disclosure and focuses the
menu toggle. If hover opens a submenu while focus is outside the navbar,
Escape dismisses it without moving focus.
Navigation and pathname changes dismiss open menus. The navbar stays mounted in
the shared frontend layout during client navigation; it is not keyed by pathname.
A guarded route-state reset closes disclosures before paint, including on browser
Back/Forward. Route and authentication updates may rerender React without replacing
the navbar DOM or reloading its logo.

## Legacy navigation

The legacy navbar keeps its original layout and direct EigenAI link. Its mobile
menu locks body scrolling while open, restoring the previous overflow on
close or unmount. Programs supports hover and click disclosure. On short
screens, the menu scrolls below the fixed bar so users can reach Login or
Profile.

## Scrolling on small screens

The legacy, redesigned, and EigenAI menus scroll vertically when their links
exceed the available height. Each menu uses `overscroll-behavior-y: none`
to stop the gesture at its edges. The property does not inherit from the page.

Tests in `navbar.test.tsx` and `pages/redesigned-navbar.test.tsx` cover both
layouts, destinations, authentication state, menu interactions, route changes,
and focus/scroll cleanup. Keep menu controls native buttons and destinations
links, and preserve their accessible names and expanded states.

Navigation uses the shared dark-surface palette and focus tokens. Its menu
control has a 44px target and a 20px icon, owned by `IconButton`.
