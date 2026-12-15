# Projects

The [`/projects` route](../../../client/src/app/(frontend)/projects/page.tsx)
renders [`ProjectsPage`](../../../client/src/features/public-site/pages/projects.tsx).
It groups projects into category carousels and offers a searchable grid of all
projects. Both views use the same [project card](../components/ProjectCard.md).

## Add or edit a project

1. Edit [`projects.json`](../../../client/src/assets/projects.json). Give the
   project a `name`, `description` and `type`. Use a value from
   [`ProjectType`](../../../client/src/features/public-site/types/projects.ts).
   Unknown categories currently fall back to `genai`.
2. Save the image as `<name>.png` in [`public/project_images/`](../../../client/public/project_images/).
   Match the project's name exactly, including case and spaces. Both the
   card and the dialog build the URL from this name. Rename the file when
   renaming the project.
3. Add `github` or `readMoreLink` for external links. The detail dialog also
   accepts `longDescription`, `teamMembers`, `tools` and `year`.
4. Check the [category carousel](../components/Carousel.md), search for the
   project, and open its dialog to verify the image and links.

## Filtering and categories

Search matches the title or short description without regard to case. Only
the grid is filtered. Carousels show all projects in each nonempty category.
For a new category, update the enum and the page's `displayNames`,
`projectTypeMap` and `gradientClassMap` together.

See the [project tests](../../../client/tests/unit/pages/projects.test.tsx)
and [layout notes](../styles/Projects.md).
