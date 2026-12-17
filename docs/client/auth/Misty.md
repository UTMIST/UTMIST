# Misty membership verification

The **Misty account** card on `/profile` lets someone link their Misty membership to an existing website account. They sign in with Supabase, enter their primary Misty email, then submit the six-digit code from that mailbox in the same website session. Linking keeps the same Supabase user ID and any records associated with it. Website sign-up, sign-in, password reset, and candidate self-service operate independently of the gateway.

CMS editors use the same linked website account to open `/cms`. Access depends
on their current [Misty grants for each collection](../Payload.md#editor-permissions).

`/api/auth/misty` exchanges the code over Misty's server-to-server API. Start, confirm, and status responses must match the environment's pinned issuer. Confirmation also requires a fresh active status for the returned Misty person UUID. The endpoint checks the same-origin browser POST and uses Vercel's `x-vercel-forwarded-for` for the client IP on hosted deployments. [Misty gateway contract](https://github.com/UTMIST/Misty/blob/main/services/gateway/docs/API.md#email-login)

## Link lifecycle

- The database stores one server-managed row per Supabase user, with a unique Misty `person_id`. Browser roles have no table privileges. Each pending request stores an opaque ID, verified Supabase session ID, and expiry. The row keeps earlier unexpired requests so a resend can preserve the original code. Linking or unlinking clears all pending requests. Email addresses and codes are kept out of the table and application logs. [Link-table migration](../../../client/supabase/migrations/20261209000000_website_misty_links.sql) · [Resend migration](../../../client/supabase/migrations/20261209000001_keep_previous_misty_challenges.sql)
- Keep the browser session open while entering the code. After a resend, choose the **Code request** that matches the email you received. A resend within the one-minute mailbox cooldown may return a new request ID without sending an email. The earlier code can still be used with its original request until it expires. Misty atomically redeems each valid code once. If confirmation is interrupted, reload the profile to check the link before starting over.
- Use `getMistyMembership()` from `@/shared/lib/server` at the point of each member-only operation. Grant access only for `status === "active"`. The helper uses the signed-in user's link and performs a fresh status lookup with caching disabled. Treat errors, inactive people, issuer mismatches, and unavailable gateway responses as a denial. Staff operations additionally require current grants from the linked person's Misty account.
- Open **Unlink Misty account** from the signed-in profile and confirm **Unlink account** in the dialog to remove verification and invalidate any pending challenge. Unlinking works during a Misty outage and releases the Misty UUID for a fresh verified link. A concurrent confirmation from before the unlink cannot restore it. When Misty offboards someone, the next membership check denies access. The link stays reserved to the existing website user until they unlink or delete their website account. Reactivation of the same Misty identity restores eligibility on the next successful check.
- Recover access to the original website account through Supabase sign-in or password reset. Misty maintainers handle access to the Misty mailbox. If a user linked the wrong website account, have them recover that account and unlink it first. Escalate a disputed or inaccessible link to Platform and Misty maintainers for review. Require verified ownership of both accounts before any operator-assisted release. Apply the same atomic update as unlinking to clear the link and pending challenge and rotate the row revision. Keep applications on their original website account.

## Staff permissions

Each hiring department has one Recruitment role. The website supplies the
`recruitment_departments.id` UUID. Misty owns the team mapping and grants.

1. A Misty superuser runs `/recruitment-assign-team` with the department UUID
   from the matching website environment and an active team. Teams can own
   multiple roles. Transferring ownership preserves existing grants.
2. An active Misty directory admin who currently belongs to that team, or a
   superuser, uses `/recruitment-access grant` or `/recruitment-access revoke`
   in Discord. The picker accepts the owning team slug or department UUID.
   The team-admin flag and job title do not confer this authority.
3. A recipient links their Misty account on `/profile`. The role permits
   posting and review in that department. All recipients need an explicit
   grant, including the admins who manage roles. Any active Misty member can
   receive the role. Review and revoke grants when someone leaves a team.

With `MISTMatch` enabled the website server checks
`GET /v1/auth/people/{person_id}/recruitment-access` on each protected request.
Only the stored link supplies the person ID. The server verifies the issuer and
active status, then restricts postings and applications to `department_ids`.
An empty list, failed lookup or mismatched identity denies access.

The [analytics dashboard](../pages/Admin.md) and Umami API check for the
explicit `analytics` role on every request. Misty returns it through the same
`cms-access` endpoint as collection roles. The server verifies the linked
account, issuer and active status. Neither website flag is required for an
already linked analyst. Payload continues to require `CMS-Access` and a
collection role. Analytics, recruitment and editing grants are independent.

### Analytics cutover

The [recruitment migration](../../../client/supabase/migrations/20261213000000_recruitment_profiles_and_postings.sql)
drops `public.user.admin`. Leave that column in place while any deployment
serving traffic still reads it. Repeat these checks in each environment.

1. Verify the website link table, Misty issuer and gateway key with `cms:read`.
   Assign the `analytics` role to its owning team with `/cms-assign-team` and
   give each intended analyst an explicit grant with `/cms-access grant`.
2. Have the analysts link their website accounts on `/profile` before the
   release. If linking is disabled, use the approved `MISTMatch` rollout
   for enrollment. This keeps Payload closed and the recruitment preview
   hidden in production.
3. Deploy the Misty-based guards before removing the column. With
   `CMS-Access` off, verify that a linked analyst can sign in, open `/admin`
   and load `/api/umami/overview`. Check that a member without the role gets
   a 403 from the API and that `/cms` stays closed.
4. If any check fails, stop before applying the recruitment migration.
   Keep the old schema available for rollback. After dropping the column,
   use a deployment that supports Misty analytics for any rollback.

## Configuration and rollout

Platform and Misty maintainers review the model, recovery, unlinking, and offboarding behavior before enabling the integration. Use synthetic website accounts and a controlled active Misty test identity for the first isolated Preview.

The profile card and `/api/auth/misty` are available when either `MISTMatch` or `CMS-Access` is On. When both are Off, the card is hidden and the route returns 404. For a CMS Preview, enable `CMS-Access` in the test browser through Vercel Toolbar and reload `/profile`. [Flag configuration](../flags.md#mistmatch-availability)

| Setting | Value |
| --- | --- |
| `MISTY_GATEWAY_URL` | Environment-specific gateway origin. Hosted origins use HTTPS. |
| `MISTY_EXPECTED_ISSUER` | `misty:staging` for Vercel Preview and `misty:production` for Production. Loopback development uses `misty:local`. |
| `MISTY_GATEWAY_API_KEY` | Dedicated server credential issued by Misty for this website environment with `auth:email`, `auth:status`, `cms:read` for analytics and [CMS editing](../Payload.md#editor-permissions), and `recruitment:read` for MISTMatch staff. |
| `SUPABASE_MISTY_SECRET_KEY` | Dedicated server secret key for the Supabase target in `NEXT_PUBLIC_SUPABASE_URL`. Supabase grants it the `service_role` privileges used by the link table and scoped recruitment functions. |

1. Confirm the Supabase target. Apply the link-table and resend migrations in order to the isolated Preview database using its SQL editor or deployment tooling. Set the environment's website Supabase URL and keys to that same target. Apply to Production only through the approved rollout. [Environment guide](../Environments.md)
2. Have Misty maintainers confirm `EMAIL_LOGIN_ENABLED=true` and issue a separate gateway key for each environment. Store credentials as server-only secrets in the matching GitHub Actions environment and Vercel project target. Add the gateway origin and issuer to the corresponding environment configuration. Scope first-use Preview variables to the verification branch. To use a local gateway, bind the development web server and gateway to loopback and use `misty:local` and development-only credentials. [Local environment variables](../../../client/env.example)
3. Complete a test link from `/profile` on the isolated Preview and check that the profile reports active membership after a reload. The Preview runtime requires `misty:staging` from `GET /v1/auth/issuer` before requesting an email and verifies the issuer again on start, confirm, and status. Test an inactive person and unlink, then verify the same website account can still sign in and use recruitment. Keep request bodies, codes, and credentials out of the verification record.
4. To disable linking and eligibility, remove the Misty gateway key from the affected Vercel target, redeploy, and revoke that key in Misty if earlier deployments still have it. Keep the database migration and link rows so accounts can still unlink and verification can resume after configuration is restored. Confirm that website sign-in and recruitment remain available.
