# Project listing styles

The [Projects page](../../../client/src/features/public-site/pages/projects.tsx)
uses Tailwind utilities and [global theme variables](../../../client/src/app/globals.css).
The [shared hero](../../../client/src/shared/ui/heroSection.tsx) owns the heading.

- Each category banner gets its colours from `gradientClassMap` on the page.
  Keep its keys aligned with [`ProjectType`](../../../client/src/features/public-site/types/projects.ts).
- The [carousel](../../../client/src/features/public-site/components/carousel.tsx)
  controls horizontal overflow, card widths, scroll snapping and edge fades.
- The search grid uses one column by default, two at `md` and three at `lg`.
  An odd final card spans the two columns at `md`.
- [Cards](../../../client/src/features/public-site/components/cards/project-card.tsx)
  share a 16:9 image frame in both views. The [detail dialog](../../../client/src/features/public-site/components/project-modal.tsx)
  renders outside the grid and carousel, so ancestor selectors on the page
  will not reach it.

Check both the grid and carousel when changing card widths, image crops or
text truncation. See [project data and image naming](../pages/Projects.md).
