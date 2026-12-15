# Careers styles

The [Careers page](../../../client/src/features/careers/pages/careers.tsx)
uses the [shared hero](../../../client/src/shared/ui/heroSection.tsx) and
[`careers.css`](../../../client/src/styles/careers.css) for the cards and listings.

- `.career-section` places the two benefits cards side by side. At 900px and
  below, the cards stack and the positions container uses narrower gutters.
- `.position-card` pairs the role details with the application link.
  At 600px and below, the details stack and the link fills the available width.
- At 400px and below, card and listing headings use smaller type.

Check narrow screens with a long title and with the optional division hidden.
See [updating the listings](../pages/Careers.md).
