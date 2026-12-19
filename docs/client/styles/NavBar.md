# Navigation styles

The [navbar](../components/NavBar.md) receives the `Web-Redesign` decision
from the [frontend layout](../layouts/Layout.md). Check the selected component
before editing its styles.

| Variant | Source | Styles |
| --- | --- | --- |
| Legacy | [`navbar.tsx`](../../../client/src/shared/ui/navbar.tsx) | [`navbar.css`](../../../client/src/styles/navbar.css) and [gradients](Gradients.md) |
| Redesigned | [`redesigned-navbar.tsx`](../../../client/src/shared/ui/redesigned-navbar.tsx) | [`redesigned-navbar.css`](../../../client/src/shared/ui/redesigned-navbar.css) |

The redesigned navbar overlays full-width public heroes and uses a cropped
fluted-glass backdrop on other routes. Check both surfaces, the mobile disclosure, focus outlines
and submenu positioning when changing spacing or contrast. [EigenAI](../pages/EigenAI.md)
provides its own navigation.
