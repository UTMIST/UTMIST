# Events

The [Events page](../../../client/src/features/events/pages/events.tsx) at
`/events` embeds a Google Calendar and loads three lists from
[`features/events/api/events.ts`](../../../client/src/features/events/api/events.ts).
The calendar and the lists are maintained separately.

| List | How to update it |
| --- | --- |
| `upcomingEvents` | Supply the date, time, location, description, tags and RSVP link. |
| `pastEvents` | Include the instructor, overview, learning goals and resource links. |
| `featuredEvents` | Set the card title, destination and artwork options. Ordering follows the array. |

Moving an event into the archive requires editing the lists. The page does
not move records automatically when the date passes. Check that each event
has a unique ID within its list and that its links resolve.

Upcoming and past events have separate search fields and tag selections.
An event must match the search and every selected tag. Featured cards are
independent of both filters. See the [page tests](../../../client/tests/unit/pages/events.test.tsx)
and [events stylesheet](../../../client/src/styles/events.css).

For events featured on the homepage, see [Home content](../PageContent.md#media-and-presentation).
Those placements have their own ordering and artwork.
