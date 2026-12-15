# Careers

The [`/careers` route](../../../client/src/app/(frontend)/careers/page.tsx)
renders [`CareersPage`](../../../client/src/features/careers/pages/careers.tsx).
It lists UTMIST's internal openings below the introduction and two benefits cards.

## Update the listings

Edit [`careers.json`](../../../client/src/assets/careers.json). Each object
must match [`Positions`](../../../client/src/features/careers/types.ts).

| Field | What to supply |
| --- | --- |
| `title` | Position name |
| `department` | Department responsible for the position |
| `division` | Division name or an empty string to hide the division and separator |
| `applicationLink` | Application destination, opened in a new tab |

The page shows positions in file order. Remove closed listings from the
array. An empty array leaves the section heading with no position cards.
Changing a listing updates the link on this page. Application intake is
documented separately in the [candidate flow](../recruitment/CandidateApplication.md).

Check that each link reaches the intended posting. See [careers styles](../styles/Careers.md)
and the [link behaviour tests](../../../client/tests/unit/pages/careers.test.tsx).
