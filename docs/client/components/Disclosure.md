# Disclosure

Import `Disclosure` from `@/shared/ui` for FAQ answers and other inline
content that visitors can expand. It renders native `details` and `summary`
elements, so pointer and keyboard activation work without client JavaScript.
Items start collapsed by default. Give related items the same `name` when
opening one should close the previous one. Use a distinct name for each
group on a page, or omit it for independent items.

```tsx
import { Disclosure } from "@/shared/ui";

<Disclosure label="Where do I apply?" name="careers-faq">
  <p>Check the open positions section for current opportunities.</p>
</Disclosure>
```

The label is plain text. The body can contain links
and other markup. Use `className` for the outer row, `summaryClassName`
for the trigger, and `indicatorClassName` for the icon. The default
indicator is a chevron. Set `indicator="plus"` for a plus sign.

Use [Dropdown](Dropdown.md) for selecting a value from a list.
