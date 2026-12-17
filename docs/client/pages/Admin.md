# Admin dashboard

The [`/admin` route](../../../client/src/app/(frontend)/admin/page.tsx)
re-exports the [recruitment admin page](../../../client/src/features/recruitment/pages/admin.tsx).
It calls `requireAdmin("analytics")` before rendering the Calendly settings and
[analytics dashboard](../../../client/src/features/recruitment/components/AdminPageClient.tsx).
See the [access rules](../auth/Architecture.md) and
[admin page tests](../../../client/tests/unit/pages/admin.test.tsx).

Applicant review lives in the [reviewer workspace](../recruitment/ReviewerWorkspace.md).
Website content editing happens in [Payload](../Payload.md) at `/cms`.

## Analytics

Set `UMAMI_API_ENDPOINT` and `UMAMI_API_KEY` on the server using
[the environment template](../../../client/env.example). The endpoint should
include the API version, for example `https://api.umami.is/v1`. Keep the API
key server-side.

The dashboard requests `GET /api/umami/overview?range=30d` on load and fetches
again when the range changes. The [handler](../../../client/src/features/public-site/api/umami-overview.ts)
checks the current [Misty analytics grant](../auth/Misty.md#staff-permissions), selects the first site returned by
Umami and requests its stats, pageviews and breakdowns.

- `range` accepts `24h`, `7d`, `30d`, `90d`, `180d`, `365d` or `all`.
  Unrecognized ranges use 30 days. The chart uses hourly samples for `24h`
  and daily samples otherwise.
- `summary` contains pageviews, visitors, visits, bounce rate and average time.
  `chart` contains the pageview series. `tables` contains pages, referrers,
  browsers, operating systems, devices and countries.
- If site discovery or the stats request returns an HTTP error, the handler
  returns 500. Failed individual metrics requests can leave a chart or table
  empty. Check the account's first site and selected date range when
  investigating unexpected values.
