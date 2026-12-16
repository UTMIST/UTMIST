# Pill link

Import `PillLink` from `@/shared/ui`. It composes `Button` with Next `Link`
for navigation and supports `tone="light"` (default), `tone="dark"`,
and `tone="accent"` for a filled link on a light surface.
For same-page fragments such as `#contact-us`, it uses a native anchor so
focus can move to a target with `tabIndex={-1}`.
For links that open a new tab, set `target="_blank"` and use `ariaLabel`
to announce the new tab. The anchor includes `rel="noopener noreferrer"`.

```tsx
<PillLink href="/projects">Our projects</PillLink>
<PillLink href="/careers" tone="dark">Join us</PillLink>
<PillLink href="#program" tone="dark" direction="down">Explore the program</PillLink>
```

All tones use a 56px height, 16px medium-weight label, 20px arrow, 12px gap and 40px circular arrow
background. The circle has a balanced 7px inset inside the 1px border; label-side
padding is 24px. Grow height and arrow together to preserve the capsule proportions.
The circle defaults to `secondary` (`#1e19b1`) with a white arrow. A theme may set
`--pill-link-accent` without changing the component's geometry; F2F uses its teal.
The optional `direction` is `right` (default) or `down` for in-page navigation.
The dark tone uses white text, a transparent fill and
muted lilac outline. Each tone uses the shared focus and hover tokens.

All homepage pill CTAs use this component without section colour overrides.
`className` is for layout. Keep action labels in sentence case and check wrapping
at the smallest supported viewport. Use `Button` or `IconButton` for state changes.
