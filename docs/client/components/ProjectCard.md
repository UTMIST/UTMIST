# Project card and detail dialog

[`ProjectCard`](../../../client/src/features/public-site/components/cards/project-card.tsx)
takes a [`Project`](../../../client/src/features/public-site/types/projects.ts)
as its props. Both the [category carousel](Carousel.md) and the
[search results](../pages/Projects.md) render `<ProjectCard {...project} />`.

The card is a button with `aria-haspopup="dialog"`. Activating it opens
[`ProjectModal`](../../../client/src/features/public-site/components/project-modal.tsx)
in a portal on `document.body`. Closing the dialog with Escape, the backdrop
or the close button restores the previous body scroll setting.

Both views derive the image path from the URL-encoded project title. Follow
the [image naming instructions](../pages/Projects.md#add-or-edit-a-project)
when changing project data. The GitHub icon indicates a repository is available.
The dialog provides the actual link and omits the additional link when
`readMoreLink` is missing or set to `#`.
