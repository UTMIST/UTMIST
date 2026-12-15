# Run the website locally

The website, API routes and Payload editor run in one Next.js app under
[`client/`](../client/README.md). For ordinary website development you need
Node 24 and access to the team's testing Supabase project. You can run the
[automated checks](#everyday-commands) without team credentials.

## Prerequisites

Use Git and a Unix shell on macOS or Linux. On Windows, follow
[Microsoft's WSL installation guide](https://learn.microsoft.com/en-us/windows/wsl/install)
and run the commands inside WSL.

### Node.js 24

Use **Node 24.22.3 or a newer 24.x patch**. This is the minimum Node 24 release supported by Payload.

Clone the repository and enter the application directory before selecting
your Node version.

```bash
git clone https://github.com/UTMIST/UTMIST.git
cd UTMIST/client
```

Choose **one** way to install Node. CI reads [`.nvmrc`](../client/.nvmrc).
[`.tool-versions`](../client/.tool-versions) pins the same version.

| Tool | Command in `client/` |
| --- | --- |
| nvm | `nvm install` on first use, then `nvm use` in new shells |
| mise | `mise install` |
| asdf | `asdf install` with the Node.js plugin installed |
| Manual installation | Install Node 24 from [nodejs.org](https://nodejs.org/) |

## Setup

### 1. Install dependencies

```bash
node -v    # expect v24.x
npm ci
```

`npm ci` installs the locked dependencies and sets up the
[pre-commit hook](../.husky/pre-commit). Run all subsequent npm commands
from `client/`.

### 2. Configure environment variables

For a fresh checkout, copy [`env.example`](../client/env.example).

```bash
cp env.example .env
```

Replace `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in
`client/.env` with the matching **testing** values from the web team.
Contributors with Vercel access can instead [pull Development settings](client/Environments.md#credential-setup)
into `.env.local`. That file takes priority over `.env`. Check for conflicting
values before switching databases.

Development and Preview share test records. Use synthetic accounts and data.
Keep `.env` and `.env.local` private and use Production credentials only in
Production.

### 3. Run it

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Restart the server after
changing environment variables.

## Optional integrations

| Feature | What to configure |
| --- | --- |
| [EigenAI venue preview](client/pages/EigenAI.md) | `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. Without it the page still offers directions. |
| [Admin analytics](client/pages/Admin.md) | `UMAMI_API_ENDPOINT` and `UMAMI_API_KEY` for Umami charts |
| Résumé uploads | Google Drive service account and folder ID from [`env.example`](../client/env.example) |
| [Feature flags](client/flags.md#local-flags-without-vercel-access) | Use the local fixtures or [connect to Vercel](client/flags.md#set-up-this-project) |
| [Misty linking](client/auth/Misty.md) | Gateway, issuer and matching Supabase server key. Enable `MISTMatch` or `CMS-Access`. |
| [Payload editor](client/Payload.md#local-setup) | `PAYLOAD_SECRET`, `PAYLOAD_DATABASE_URI`, `CMS-Access` and a linked website account with [Misty grants](client/Payload.md#editor-permissions) |

The editor uses the same server at [`/cms`](http://localhost:3000/cms).
Docker is needed only if you choose disposable local Postgres. If you're
testing Home edits, follow the [migration and publishing steps](client/PageContent.md#initial-content-and-migrations)
before enabling CMS reads.

### Google Maps venue preview

Request the shared development key from the web team. To provision a key,
a project administrator can enable **Maps Embed API** for UTMIST and create
an API key in the [Google Cloud console](https://console.cloud.google.com/google/maps-apis/credentials).
The embed URL exposes the key to browsers. Restrict it to Maps Embed API and
the website referrers that use it, including `http://localhost:3000/*` for
local development. Add the key to the appropriate GitHub Actions secrets
and Vercel project environments for deployments.

## Everyday commands

Before pushing, run the same three checks as the pre-commit hook.

```bash
npm run lint && npm run typecheck && npm test
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local server with hot reload |
| `npm run lint:fix` | Apply automatic ESLint fixes |
| `npm run typecheck` | Generate Next.js route types and run TypeScript |
| `npm run test:watch` | Re-run Jest on changes |
| `npm run build` | Generate Payload files and build the site for production |
| `npm start` | Serve the production build locally |

See [test commands](../client/tests/README.md), [Payload generation](client/Payload.md#generated-files-and-commands)
and [CI checks](../CONTRIBUTING.md#what-ci-checks) for more detail.

## Troubleshooting

- **`EBADENGINE`** — [select Node 24](#nodejs-24) in the current shell and
  rerun `npm ci`. The project enforces this version through [`.npmrc`](../client/.npmrc).
- **Missing Supabase variables or an invalid URL** — replace both template
  values in [step 2](#2-configure-environment-variables), check `.env.local`
  and restart the server.
- **`/cms` returns 404** — check [`CMS-Access`](client/Payload.md#availability-flag-443).
  If the editor opens but collections are missing, check the account's Misty grants.
- **Postgres connection fails** — verify the target, port and URL encoding in
  `PAYLOAD_DATABASE_URI`. For Compose, run `npm run payload:db:start` and
  [initialize the schema](client/Payload.md#initialize-the-migration-schema).
- **TypeScript reports missing image declarations** — `npm run typecheck`
  generates `next-env.d.ts` before running the compiler.
- **WSL issues** — see [Microsoft's troubleshooting guide](https://learn.microsoft.com/en-us/windows/wsl/troubleshooting).

Next, [pick an issue](../CONTRIBUTING.md#picking-something-to-work-on) or
[browse the documentation](README.md).
