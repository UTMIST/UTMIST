# Legacy homepage hero card

[`HeroCard`](../../../../client/src/features/public-site/components/cards/hero-card.tsx)
pairs a photo with a heading and paragraph. The
[legacy homepage](../../../../client/src/features/public-site/pages/home-legacy.tsx)
uses it for the introduction and mission.

[`HeroCardProps`](../../../../client/src/features/public-site/types/home.ts)
requires a statically imported image (`StaticImageData`), `title` and
`description`. The title also supplies the image's alternative text.

```tsx
import HeroCard from "@/features/public-site/components/cards/hero-card";
import photo from "@/assets/photos/eigenai-exec-photo.webp";

<HeroCard image={photo} title="Who We Are" description="Meet the team." />
```

The image fills its container using `object-fit: cover`. The
[legacy stylesheet](../../../../client/src/styles/home.css) defines the
`hero-card-*` classes. The [redesigned homepage](../../pages/Home.md)
uses its own section layout.
