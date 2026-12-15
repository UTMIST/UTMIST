<p align="center">
  <a href="https://www.utmist.ca/">
    <img src="docs/images/UTMIST_logo.png" alt="UTMIST" width="160">
  </a>
</p>

# UTMIST website

The University of Toronto Machine Intelligence Student Team (UTMIST)
uses this site to share student projects, promote events and recruit members.
This repository contains the public website, member accounts, recruitment
tools and content editor in one [Next.js application](client/README.md).

[Visit the site](https://www.utmist.ca/) · [Browse the docs](docs/README.md) ·
[Report a bug](https://github.com/UTMIST/UTMIST/issues/new?template=bug_report.md) ·
[Request a feature](https://github.com/UTMIST/UTMIST/issues/new?template=feature_request.md)

## Run locally

Use **Node.js 24**. These commands assume a fresh checkout and nvm.
See [Node setup](docs/Setup.md#nodejs-24) for other version managers.

```bash
cd client
nvm install
npm ci
cp env.example .env
```

Ask the web team for the **testing** values of `NEXT_PUBLIC_SUPABASE_URL`
and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Put them in `client/.env`, then run
`npm run dev` from `client/` and open [localhost:3000](http://localhost:3000).
Keep credentials out of Git. The [setup guide](docs/Setup.md) covers Windows,
other version managers and optional integrations.

## Contribute

- **Joining the team?** Start with [onboarding](docs/ONBOARDING.md).
- **Looking for a task?** Browse [good first issues](https://github.com/UTMIST/UTMIST/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22)
  and comment to claim one. [Areas](docs/AREAS.md) describe the work on an
  issue. [Zones](docs/ZONES.md) identify who reviews the files in a PR.
- **Updating site content?** Find the [page guide](docs/README.md#pages-and-workflows)
  or follow the [Home publishing instructions](docs/client/PageContent.md).

Before pushing, run `npm run lint && npm run typecheck && npm test` from
`client/`. Follow the [contribution guide](CONTRIBUTING.md) to open a PR.
Merging to `main` triggers the production deployment.

## License

[MIT](LICENSE.txt)
