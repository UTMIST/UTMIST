# Homepage FAQ

Each entry contains a `question` and an `answer`. The legacy homepage reads
[`home-faq.ts`](../../../client/src/features/public-site/data/home-faq.ts)
from the [static Home data](../../../client/src/features/public-site/data/home-page.json).
The redesigned homepage reads the FAQ section from [Home](../PageContent.md),
which can use published content in local development or Preview.

The legacy `components/faq.tsx` uses React state to show one answer at a time and
styles from `styles/faq.css`. Its plus icon rotates when expanded.

The redesigned page uses native `details`/`summary` elements. Each question is
independently expandable with pointer or keyboard input and works without
JavaScript. Its scroll entrance uses the homepage motion controller. Keep the
question inside `summary` and decorative plus icons hidden from assistive
technology; do not replace the native disclosure with a click-only container.

When changing controls, test disclosure behaviour independently of wording and styling.
