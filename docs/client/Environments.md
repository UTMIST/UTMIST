# Production and testing environments

The website has two hosted Supabase environments. `testing` is a persistent
branch under the existing **UTMIST Website** project, with an independent
database, Auth service, Storage service, API URL, and credentials.

| Consumer | Supabase target | Payload schema / login |
| --- | --- | --- |
| Vercel Production | `gqqgsvhzonratwkmjiji` (`main`) | `payload` / `utmist_payload` in Production |
| Vercel Preview | `lrbvknlviodxhhuautfi` (`testing`) | `payload` / `utmist_payload` in testing |
| Vercel Development | `lrbvknlviodxhhuautfi` (`testing`) | Same testing records and login as Preview |
| GitHub CI build | GitHub **Preview** environment → testing | Testing credentials, or the complete placeholder set when secrets are unavailable |
| GitHub production deploy | GitHub **Production** environment → production | Production credentials; environment restricted to the `main` branch |

Preview and Development intentionally share test records. They are isolated
from Production, not from each other. Disposable local Compose remains an
option for schema experimentation. This document covers Supabase and Payload;
external integrations such as Google Drive have their own credential setup.

## Credential setup

Configure these existing application variables separately for each target:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `PAYLOAD_DATABASE_URI`
- `PAYLOAD_SECRET`

Vercel also has `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; keep its target aligned
even though the application currently reads the legacy anonymous key.
Production and testing have different CMS passwords and signing secrets.
Neither environment uses Supabase's `postgres` administrator as its CMS login.

Vercel Production/Preview Payload values are Secrets. Development values are
encrypted, readable configuration so authorized contributors can pull them.
Never put a CMS password, signing secret, or service-role key in a browser
variable. Do not copy Production credentials into a local env file.

From `client/`, link the correct Vercel project and pull Development settings
into a new ignored file (back up any existing `.env.local` first):

```bash
vercel link --yes --project client --scope utmist-infrastructure
vercel env pull .env.local --environment=development --scope utmist-infrastructure
```

Check for conflicting shell variables or `.env.development.local` overrides.
The effective Supabase hostname must be `lrbvknlviodxhhuautfi.supabase.co`.
The testing CMS session pooler is `aws-0-us-east-2.pooler.supabase.com:5432`,
database `postgres`, pooled username `utmist_payload.lrbvknlviodxhhuautfi`.
The [Payload adapter](../../client/src/cms/database.ts) verifies Supabase TLS.
Apply [hosted migrations](Payload.md#hosted-migrations) explicitly. Use
[Compose](Payload.md#local-setup) to experiment with schema changes.

## Schema and synthetic content

When provisioning a testing branch, copy schema definitions and access rules
without copying Production data. Create a scoped `utmist_payload` role with
its own password before replaying migrations that reference the role. Verify
the schema before marking a migration as applied.

Use synthetic accounts and records in testing. Production users, resumes,
editor accounts, and content are not test fixtures. For a test login, a
testing-project administrator can use Auth → Users → Add user, choose a fake
test identity, and confirm it explicitly. Sign in using email/password.
The profile trigger creates its application profile. No production Auth user
or session is reused. OAuth provider/SMTP secrets are not copied by branching;
configure testing providers separately if a feature needs them.

For CMS testing, link a test website account to Misty, grant it the role for
the collection under test, and use synthetic records in that collection. Follow the
[Preview verification steps](Payload.md#isolated-preview-verification) and
[Home edit walkthrough](ContentReader.md#end-to-end-verification).

Apply reviewed schema changes explicitly to testing before Production. Do not
use schema resets or automatic development schema push on the shared branch.
When cleaning a test, remove only its own records. Empty shared tables are not
a safe cleanup strategy when other developers use the same environment.

Testing Auth redirects allow localhost/127.0.0.1 on port 3000 and
`https://*-utmist-infrastructure.vercel.app/**`. Its default site URL is
`http://localhost:3000`; preview flows should supply their own callback URL.

## CI guard and rollout

[`verify-database-target.mjs`](../../scripts/verify-database-target.mjs) checks
the API URL/key project claim, scoped CMS role, pooler, database, URI options,
and presence of a signing secret before each GitHub build. A CI build cannot use
Production values; a production deploy cannot use testing or placeholders.
The key-claim check does not verify a JWT signature or replace live access
tests. Guard tests run as a required step in the existing `build` job.

When changing credentials or database targets, verify each GitHub environment
and Vercel target against the table above. Refresh active previews because
older deployments retain their configuration. Retire deployments with stale
credentials or revoke those credentials. Verify synthetic edits in testing and
confirm that Production rejects testing credentials and sessions. Record the
deployment IDs and results in the related issue or PR.

The persistent testing branch consumes compute while idle. See
[Supabase branch pricing](https://supabase.com/docs/guides/platform/manage-your-usage/branching)
and [the environment isolation issue](https://github.com/UTMIST/UTMIST/issues/374).
