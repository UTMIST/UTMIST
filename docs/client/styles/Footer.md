# Footer CSS Documentation

## Core Styles

### Container (`.footer-container`)
- 329px minimum desktop height matching the Figma frame
- Shared `FlutedGlassBackground` WebGL renderer used by the homepage header
- Optional colour supplied through `--footer-accent` and passed into the shader
- The header's existing WebP is the common no-WebGL/context-loss fallback
- Dark surface with white text and Instrument Sans

### Content (`.footer-content`)
- Centered maximum width of 1440px
- 90px desktop side gutters, reduced fluidly on narrower screens
- Wordmark/tagline at the left and social links at the right
- Column layout below 768px

### Brand (`.footer-wordmark`, `.footer-tagline`)
- Reuses the Figma source wordmark already stored at
  `assets/logos/utmist-wordmark-white.png`
- 332px desktop wordmark width
- 20px tagline type with a 362px maximum width

### Social links (`.footer-socials`, `.footer-social-link`)
- Six 44px targets with 15px gaps, matching the Figma placement
- Existing platform-specific repository icons remain 20px and are rendered white
- Visible white focus outline and restrained hover feedback
- Three columns below 360px so targets never overflow

## Dependencies
- CSS variables:
  - `--footer-accent`
  - `--font-eigen-body`
  - `--ui-transition-duration`
  - `--ui-transition-ease`

The animation implementation and fallback visibility rules live in
`shared/ui/fluted-glass-background.css`; `footer.css` owns only footer composition.

## File Location
footer.css

## Usage
Applied to the shared public-site footer while `Web-Redesign` is enabled.
Flag-off traffic uses the legacy appearance, and EigenAI retains its custom
event footer. Page components do not duplicate or reach into these styles.
