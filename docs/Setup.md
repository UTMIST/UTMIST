# Development Environment Setup

This is the only setup guide you need. If you get through it and `npm run dev`
serves the site at `http://localhost:3000`, you are ready to pick up an issue —
see [CONTRIBUTING.md](../CONTRIBUTING.md).

The site is a single full-stack Next.js app living in `client/`. Server-side
logic is in route handlers under `client/src/app/(frontend)/api/` and the
embedded Payload route group. There is no separate backend service to run.

## Prerequisites

### Node.js 24

Use **Node 24.22.3 or a newer 24.x patch**. Payload requires at least
24.22.3 on the Node 24 line. Older versions fail in ways that do not name the real cause — Next 16
refuses to start, and Jest crashes inside its own config loader. `npm install`
will stop you before you get that far.

The version is pinned in [`client/.nvmrc`](../client/.nvmrc) and
[`client/.tool-versions`](../client/.tool-versions), so a version manager will
pick it up automatically:

```bash
cd client

nvm use          # nvm — reads .nvmrc, add `nvm install` first time
mise install     # mise — reads .tool-versions
asdf install     # asdf — reads .tool-versions
```

No version manager? Install Node 24 LTS from
[nodejs.org](https://nodejs.org/). Then confirm:

```bash
node -v          # must print v24.22.3 or a newer v24.x
```

### Operating system

macOS and Linux work directly.

On Windows, use **Windows Subsystem for Linux** — the tooling here assumes a
UNIX shell, and every command in this guide is written for one. See
[Microsoft's WSL installation guide](https://learn.microsoft.com/en-us/windows/wsl/install);
Ubuntu 22.04 or newer is a good default.

## Setup

### 1. Clone and install

```bash
git clone https://github.com/UTMIST/UTMIST.git
cd UTMIST/client
npm install
```

### 2. Configure environment variables

The app reads its configuration from `client/.env`. Copy the template:

```bash
cp env.example .env
```

Then fill in the values. [`client/env.example`](../client/env.example) documents
each one and marks which are required — the app will not boot without the
Supabase pair, Payload requires its secret and Postgres URI when `/cms` is
used, and `npm run build` fails without the Google Maps key.

**You will not be able to fill these in on your own.** Ask a web team lead for
access to the shared credentials.

`.env` is gitignored. Never commit it.

Hosted local development uses the shared **testing** Supabase branch, also
used by Vercel previews. Production credentials are reserved for Production.
See [environment setup](client/Environments.md) for the target identities,
Development env pull, synthetic accounts, and optional local Compose setup.

### Google Maps venue preview

Ask a web team lead for the shared development value of
`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. Google Cloud administrators can create one by
selecting the UTMIST project in the
[Google Cloud console](https://console.cloud.google.com/google/maps-apis/credentials),
enabling **Maps Embed API**, and creating an API key under **APIs & Services >
Credentials**. Configure the key with both of these restrictions:

- **Application restriction:** Websites, including `http://localhost:3000/*`
  for local development and the production/preview HTTPS origins that use it.
- **API restriction:** Maps Embed API only.

Put the value in `client/.env` and restart `npm run dev`:

```dotenv
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_key_here
```

The `NEXT_PUBLIC_` prefix means the key is intentionally included in the
browser-visible embed URL. Referrer and API restrictions are therefore
required; never rely on the environment file alone to protect it. Deployment
owners must also add the value to GitHub Actions secrets and the appropriate
Vercel project environments.

### 3. Run it

```bash
npm run dev
```

The site is served at `http://localhost:3000`.

The Payload editor is served by the same process at `http://localhost:3000/cms`.
It creates its tables only in the configured Postgres `payload` schema. See
[`docs/client/Payload.md`](client/Payload.md) before using it for the first time.

## Everyday commands

Run these from `client/`:

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm start` | Serve a production build (run `build` first) |
| `npm run lint` | ESLint |
| `npm run lint:fix` | ESLint, fixing what it can automatically |
| `npm run typecheck` | Generate Next route types, then typecheck |
| `npm test` | Full Jest suite |
| `npm run test:watch` | Jest, re-running on change |
| `npm run payload:generate-types` | Refresh generated Payload document types |
| `npm run payload:generate-importmap` | Refresh Payload admin component imports |

Before pushing, run the three checks CI gates on:

```bash
npm run lint && npm run typecheck && npm test
```

Installing the client dependencies also configures a pre-commit hook that runs
the test suite, typecheck, and lint check. A commit is blocked if any check
fails.

See [docs/client/Testing.md](client/Testing.md) for how the test suite is
organized and how to add tests.

## Troubleshooting

**`npm ERR! code EBADENGINE` … `Required: {"node":"24.x"}`**

You are on the wrong Node version. This is the error working correctly — it is
telling you up front instead of letting Next or Jest fail confusingly later.
Switch to the pinned Node 24 patch (see [Prerequisites](#nodejs-24)) and re-run.

**`Missing Supabase environment variables. Please check your .env file.`**

`client/.env` is missing or incomplete. See
[step 2](#2-configure-environment-variables). Restart the dev server after
editing it — Next only reads env files at startup.

**EigenAI shows a directions link instead of an embedded map**

`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is optional. When it is unset, `/eigenai`
remains usable and shows a directions link in place of the embedded map.

**`Error: cannot connect to Postgres` when opening `/cms`**

Check `PAYLOAD_DATABASE_URI`, including URL-encoding special characters in the
password. The database role must be able to create and use objects in the
dedicated `payload` schema. Do not use the production database for local work.

**`tsc` reports errors for every image import**

Run `npm run typecheck` rather than `tsc --noEmit` directly. The type
declarations for image imports live in `next-env.d.ts`, which Next generates and
git ignores; the `typecheck` script runs `next typegen` first to produce it.

**WSL problems**

See [Microsoft's WSL troubleshooting guide](https://learn.microsoft.com/en-us/windows/wsl/troubleshooting).

## Where to go next

- [CONTRIBUTING.md](../CONTRIBUTING.md) — branching, commits, PRs, picking an issue
- [docs/FileStructure.md](FileStructure.md) — how the repo is laid out
- [docs/client/](client/) — per-page and per-component reference
- [client/README.md](../client/README.md) — auth and architecture notes
