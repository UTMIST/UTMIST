# Blog styles

The [Blog page](../../../client/src/features/public-site/pages/blog.tsx) uses
the [shared hero](../../../client/src/shared/ui/heroSection.tsx) and sets the
featured and recent grids with Tailwind. At `lg`, the first featured card
occupies two of the three columns. Recent cards use one column by default,
two at `sm` and three at `lg`.

[`blog.css`](../../../client/src/styles/blog.css) provides the archive search
field, icon and scrollbar styles. The page sets the scroll container's maximum
height and shows a mobile cue when more than four results remain and the
visitor has yet to reach the bottom.

See [article ordering and archive search](../pages/Blog.md).
