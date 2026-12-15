# Gradient tokens

[`gradients.css`](../../../client/src/styles/gradients.css) defines the gradient
variables. Some reference colours in [`globals.css`](../../../client/src/app/globals.css),
so check both files before changing a shared value.

| Token | Use |
| --- | --- |
| `--gradient-logo` | Legacy navbar wordmark |
| `--gradient-spot` | Radial accent |
| `--gradient-bl1` | Dark gradient for text such as the shared hero title |
| `--gradient-b1`, `--gradient-b2`, `--gradient-b3`, `--gradient-action` | Blue backgrounds and actions |
| `--gradient-line-1`, `--gradient-line-2` | Decorative rules and borders |
| `--gradient-proj1` through `--gradient-proj4` | Category colours available to components |
| `--gradient-search` | Search field accent |

Use the existing token in the component's stylesheet or with a Tailwind
arbitrary value such as `bg-[image:var(--gradient-b2)]`. The
[Projects page](Projects.md) defines its own category mapping in the page
component. Check actual token references before changing a gradient globally.
