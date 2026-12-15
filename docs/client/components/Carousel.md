# Project carousel

[`ProjectCarousel`](../../../client/src/features/public-site/components/carousel.tsx)
receives a `projects` array of [`Project` objects](../../../client/src/features/public-site/types/projects.ts).
The [Projects page](../pages/Projects.md) filters by category before rendering
one carousel for each nonempty group.

```tsx
import { ProjectCarousel } from "@/features/public-site/components/carousel";
import type { Project } from "@/features/public-site/types/projects";

export function Category({ projects }: { projects: Project[] }) {
  return <ProjectCarousel projects={projects} />;
}
```

Each item renders a [`ProjectCard`](ProjectCard.md). The previous and next
buttons scroll the container by 300 pixels with smooth scrolling. The browser
snaps to a card's start edge. The component checks the scroll position on
mount and on scroll to show or hide the arrows and edge fades. The right
arrow disappears within ten pixels of the end.
