# Running client tests

Run these commands from [`client/`](../) with Node 24 after `npm ci`.
Jest and React Testing Library come with the project. The suite uses test
values and mocks, so you can run it before configuring the site credentials.

```bash
npm test
npm test -- --runTestsByPath tests/unit/pages/auth.test.tsx
npm run test:unit
npm run test:integration
npm run test:watch
npm run test:coverage
```

| Directory | What belongs here |
| --- | --- |
| [unit/](unit/) | Validation, guards, handlers, components and other isolated behaviour |
| [unit/pages/](unit/pages/) | Page interactions, redirects, data handling and error states |
| [integration/](integration/) | Flows across modules, including CMS access, Flags Explorer and Misty linking |
| [utils/](utils/) | Shared mocks, data and assertion helpers |

[`jest.config.js`](../jest.config.js) discovers tests under this directory.
[`jest.setup.js`](../jest.setup.js) provides the default browser, navigation
and environment mocks. Use the [testing guide](../../docs/client/Testing.md)
for examples. Cover behaviour changes and leave static copy and styling out
of assertions.

The [CMS server-action check](../../docs/client/Testing.md#payload-server-action-runtime-regression)
runs separately under Node against a production build. Use `npm run build`
followed by `npm run test:cms-actions` when checking that path.
