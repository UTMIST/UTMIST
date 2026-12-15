# Careers page styles

The redesigned [Careers page](../pages/Careers.md) uses shared sections,
`PillLink` actions and the standard [PublicSiteHero](../components/PublicSiteHero.md).
The hero owns its height, typography, navigation clearance, glass backdrop and
playback control. The photo strip follows it directly.

[`careers.css`](../../../client/src/styles/careers.css) scopes typography to
the redesigned page, alternates the blue and teal department headers and
connects the recruitment periods. The horizontal timeline becomes vertical
on small screens. Department cards use white description panels and an
optional outlined link.

The photo carousel repeats its strip for a seamless loop. Only the first
copy supplies image descriptions to assistive technology. Reduced motion
disables the loop and shows a single static grid.

When `Web-Redesign` is off, `src/styles/careers-legacy.css` scopes the retained
presentation to the legacy Careers page.

Check narrow screens with long titles, missing divisions, and closed roles.
See [updating the listings](../pages/Careers.md#update-the-static-listings).
