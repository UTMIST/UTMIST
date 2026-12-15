# Blog

The [`/blog` route](../../../client/src/app/(frontend)/blog/page.tsx) renders
[`BlogPage`](../../../client/src/features/public-site/pages/blog.tsx), the
DeMISTify newsletter archive.

## Add or reorder an article

Edit the `posts` array in [`posts.json`](../../../client/src/assets/posts.json).
Supply `title`, `date`, `author` and the article `url`. An `image` is optional.
The [blog helpers](../../../client/src/features/public-site/api/blog.ts) use
array order, so inserting a new article at the top shifts the older entries.

| Array positions | Where articles appear |
| --- | --- |
| 1–3 | One large featured card and up to two small cards |
| 4–9 | Recent posts grid |
| 10 onward | Searchable archive |

The page loads these groups on mount. Search matches a substring of the
archive title or date, ignoring case. It leaves the featured and recent
sections unchanged.

Check the article's destination and placement on `/blog`. For behaviour
changes, see the [blog tests](../../../client/tests/unit/pages/blog.test.tsx).
For layout changes, see [blog styles](../styles/Blog.md).
