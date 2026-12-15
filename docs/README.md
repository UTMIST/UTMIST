# Website documentation

[Run the site locally](Setup.md) · [Join the team](ONBOARDING.md) ·
[Contribute a change](../CONTRIBUTING.md) · [Back to the repository](../README.md)

## Find your way around

| Task | Start here |
| --- | --- |
| Find a route, feature or shared import | [Repository layout](FileStructure.md) and [app architecture](../client/README.md) |
| Pick an issue or find a reviewer | [Issue areas](AREAS.md), [code ownership](ZONES.md) and [project roadmap](Project-Roadmap.md) |
| Run a focused test or add coverage | [Test commands](../client/tests/README.md) and [testing guide](client/Testing.md) |
| Change site navigation or page structure | [Root layouts](client/layouts/Layout.md), [navigation](client/components/NavBar.md), [footer](client/components/Footer.md) and [404 handling](client/NotFound.md) |
| Work on reusable UI | [Component notes](client/components/), [gradients](client/styles/Gradients.md), [styles](client/styles/) and [assets](client/assets/) |

## Pages and workflows

- **Home** — [page and layout variants](client/pages/Home.md),
  [editing and publishing](client/PageContent.md), [styles](client/styles/Home.md)
  and [types](client/types/Home.md).
- **Public pages** — [Blog](client/pages/Blog.md), [Careers](client/pages/Careers.md),
  [Projects](client/pages/Projects.md), [Events](client/pages/Events.md),
  [EigenAI](client/pages/EigenAI.md) and [Sponsors](client/pages/Sponsors.md).
- **Member accounts** — [Supabase sessions and guards](client/auth/Architecture.md)
  and [Misty membership verification](client/auth/Misty.md). See the
  [historical auth audit](client/auth/Audit.md) for earlier findings.
- **Recruitment** — [data contracts](client/recruitment/Contracts.md),
  [candidate applications](client/recruitment/CandidateApplication.md),
  [reviewer workspace](client/recruitment/ReviewerWorkspace.md) and
  [admin dashboard](client/pages/Admin.md).

## Environments and content management

| Task | Guide |
| --- | --- |
| Choose development or preview credentials | [Environment targets](client/Environments.md) |
| Test a feature locally or with Vercel Toolbar | [Feature flags](client/flags.md) |
| Open the editor, check permissions or run migrations | [Payload CMS](client/Payload.md) |
| Find where a page gets its content | [Collection inventory and seed](client/CMSCollections.md) and [content reader](client/ContentReader.md) |
| Plan a new content type | [CMS structure and publishing model](client/CMSStructure.md) |

When a change affects a page or component, update its note under
[`docs/client/`](client/) in the same PR. Keep commands in the relevant setup or
testing guide and link to them from other notes.
