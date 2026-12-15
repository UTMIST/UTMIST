# Homepage sponsors

[`Sponsors`](../../../client/src/features/public-site/components/sponsors.tsx)
renders the scrolling logo strip on the legacy homepage. It takes no props.
It repeats the logo list to keep the animation continuous. Each logo links
to the sponsor's site in a new tab.

The [static homepage data](../../../client/src/features/public-site/data/home-page.json)
supplies sponsor entries. [`home-sponsors.ts`](../../../client/src/features/public-site/data/home-sponsors.ts)
maps bundled asset keys to imported images. The legacy strip includes only
entries that reference a bundled asset. Its styles live in
[`home.css`](../../../client/src/styles/home.css).

The [redesigned mosaic](../../../client/src/features/public-site/components/sponsor-mosaic.tsx)
can also show published partners when the CMS reader is active. See
[logo preparation](../assets/SponsorLogos.md) and
[partner publishing](../PageContent.md#media-and-presentation).
