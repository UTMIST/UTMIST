# Homepage types

## Page content

Import `HomePageContent` and `homePageSchema` from `@/shared/lib`.
The [schema](../../../client/src/shared/lib/content/home-page.ts) validates
the eight homepage sections and their links, media and event placements.
Both the [bundled data](../../../client/src/features/public-site/data/home-page.ts)
and published CMS content use that contract. See [Home publishing](../PageContent.md)
for the editable fields.

| Component | Data contract |
| --- | --- |
| [Home event card](../components/HomeEventCard.md) | [`pageEvent`](../../../client/src/features/public-site/data/home-events.ts) converts a placement to `HomeEvent`, including category, destination and artwork. |
| [Impact tiles](../components/HomeImpactTiles.md) | The impact section supplies ordered statistics. [`StatItem`](../components/Statistics.md) supports optional class names for the wrapper, number and description. |
| [Sponsor mosaic](../components/Sponsors.md) | `HomePageContent["sponsors"]["items"]` contains bundled or externally sourced logo entries. |
| [FAQ](../components/Faq.md) | Each entry provides a `question` and `answer`. |

## Legacy components

[`types/home.ts`](../../../client/src/features/public-site/types/home.ts)
defines `Event` and `EventCardProps` with `title`, `description` and `url`
for [event cards](../components/cards/EventsCard.md). [`HeroCardProps`](../components/cards/HeroCard.md)
takes a static image, title and description.

The legacy [organization section](../components/OrganizationImpact.md)
receives `HomeImpactContent` from the [impact loader](../../../client/src/features/public-site/lib/home-impact.ts).
