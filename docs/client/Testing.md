# Client testing guide

For the commands and suite layout, see the [tests README](../../client/tests/README.md).
Run npm commands from `client/`. To filter by test name, for example, run
`npm test -- -t "redirects to /auth"`.

## Stack

[`jest.config.js`](../../client/jest.config.js) uses `next/jest` with Jest 30,
jsdom and V8 coverage. React Testing Library, `jest-dom` and `user-event`
support component tests. Files ending in `.test` or `.spec` with a JS, JSX, TS
or TSX extension are discovered under `client/tests/`. Put page behaviour tests
in [`unit/pages/`](../../client/tests/unit/pages/).

## Running tests

Run `npm test` for the full Jest suite. For a single page, use
`npm test -- --runTestsByPath tests/unit/pages/auth.test.tsx`. The following
runtime check is separate from Jest.

### Payload server-action runtime regression

After `npm run build`, run `npm run test:cms-actions` manually from `client/`.
This check is not part of CI. Node 24 executes the TypeScript test in
`runtime-tests/cms-server-actions.test.ts` against a temporary local production
server; Jest does not discover this separate suite.

This test reads the build's action manifest and submits the real Payload
`switchLanguageServerAction`. It uses the current action ID/encryption key and
the Next.js closure wire format to encode the captured cookie prefix. An enabled
control must set `payload-lng=fr`, so a stale action ID or invalid payload cannot
make the disabled assertions pass accidentally. Off → On → Off uses one build
and the same synthetic editor cookie. Disabled POSTs must return `404` with
`no-store` and leave the language cookie unchanged, including form POSTs without
the `Next-Action` header.

The server uses synthetic configuration, signed local flag overrides and an
unreachable database. The action request includes Next's forwarding header to
skip rendering the database-backed editor after dispatch. No Payload layout or
action is mocked, no Vercel flag is changed, and the server stops after the test.
Update the closure helper if a Next/Payload upgrade changes the protocol; the
enabled control will catch that change. Live Vercel propagation still requires
separate testing with Development/Preview access.

## Globals already mocked for you

[`jest.setup.js`](../../client/jest.setup.js) auto-applies these to every test:

- `next/navigation` — `useRouter` returns mock methods, `useSearchParams` returns empty parameters and `usePathname` returns `/`. Override them per file to inspect navigation.
- `next/image` — replaced with a plain `<img>` so tests do not need a real loader.
- `global.fetch` — set to `jest.fn()`; rebind it per test as needed.
- `process.env.NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` — populated with test values.
- Vercel environment, OIDC and flag keys are cleared so tests can provide synthetic configuration.
- `console.error` — suppresses the noisy `ReactDOM.render is deprecated` warning only.

## Path alias

`@/` resolves to `client/src/` through `moduleNameMapper`. Include the route
group when testing a page through its route file, for example
`@/app/(frontend)/auth/page` for `/auth`.

## Standard page-test template

This example checks where a career listing sends the visitor. The fixture
controls the destination, so editors can change the live listings and labels
without breaking the test.

```tsx
import { render } from '@testing-library/react';

jest.mock('@/assets/careers.json', () => [
  { title: 'Developer', department: 'Engineering', division: '', applicationLink: 'https://example.org/apply' },
]);

import CareersPage from '@/app/(frontend)/careers/page';

it('opens the application link in a new tab', () => {
  const { container } = render(<CareersPage />);
  const link = container.querySelector('a[href="https://example.org/apply"]');
  expect(link).toHaveAttribute('target', '_blank');
});
```

Rules of thumb:

- **Test behavior, not presentation.** Do not assert exact page copy, headings,
  labels, CSS classes, colors, spacing, typography, gradients, layout,
  decorative elements, or snapshots whose purpose is visual/content parity.
- **Use stable control identity for behavior tests.** Prefer form field IDs,
  input names, destination URLs, ARIA state such as `aria-expanded`, and
  purpose-built test IDs on mocked boundaries. Accessible-name queries are
  appropriate when the accessible name itself is the contract; do not use
  them merely to locate a control by mutable marketing copy.
- **Mock heavy or leaf components** (carousels, people grids, third-party widgets) so a page test only fails when the page behavior itself breaks. Real, simple sub-components can be left unmocked.
- **One `describe` block per page**, named after the page.
- **`it('does X')` not `it('should do X')`** — match the existing suite's voice.
- **Mock external IO at the boundary**: `fetch`, Supabase clients, `next/navigation`, feature API modules.
- **Mocking a single shared UI component**: mock the underlying file
  directly (`@/shared/ui/heroSection`, `@/shared/ui/dropdown`, …) rather than
  a whole barrel. Jest intercepts by resolved module path, so mocking the file
  that backs one barrel re-export is enough — mocking the barrel itself would
  mean re-exporting every other component too. Page code still imports from
  the barrels (`import { HeroSection } from '@/shared/ui'`,
  `import { Dropdown } from '@/shared/ui/client'`); only the test's
  `jest.mock()` call uses the deep path.
- **Know which UI barrel the page imports**: `@/shared/ui` holds server-safe
  primitives (Button, Input, Textarea, Footer, HeroSection) and pulls in no
  Supabase or other browser-only code — pages that only use primitives need no
  Supabase-related mocks. `@/shared/ui/client` is the chrome barrel (Navbar,
  select/dropdown); importing anything from it loads
  navbar.tsx → `@/shared/lib/client` → supabase-js → the ESM-only `isows`
  package, which Jest cannot parse. Tests for pages that import from
  `@/shared/ui/client` must stub that boundary first:

  ```tsx
  jest.mock('@/shared/lib/client', () => ({
    useUser: () => ({ user: null, loading: false }),
  }));
  ```

## Cookbooks

### Mocking `next/navigation` to assert redirects

```tsx
const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

// ...
await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/auth'));
```

For `useParams` (dynamic routes like `applicants/[profile]`):

```tsx
const mockUseParams = jest.fn();

jest.mock('next/navigation', () => ({
  useParams: () => mockUseParams(),
}));

mockUseParams.mockReturnValue({ profile: 'a1' });
```

### Mocking `fetch`

```tsx
(global.fetch as jest.Mock) = jest.fn().mockResolvedValue({
  ok: true,
  json: async () => ({ items: [] }),
});

// later, assert request shape:
expect(global.fetch).toHaveBeenCalledWith(
  '/api/apply',
  expect.objectContaining({ method: 'POST' })
);
```

### Mocking Supabase

Client components get Supabase through the `@/shared/lib/client` barrel, not
a deep import — mock the barrel, providing only what the component under
test actually calls:

```tsx
const mockGetUser = jest.fn();
const mockUpdateUser = jest.fn();

jest.mock('@/shared/lib/client', () => ({
  supabase: {
    auth: {
      getUser: () => mockGetUser(),
      updateUser: (...args: unknown[]) => mockUpdateUser(...args),
    },
  },
}));
```

To exercise real guards in a server component test, mock the Supabase client
that the guards call. See the [server component example](#server-async-components).

### Auth flows (`@/shared/lib/client`)

```tsx
const mockLogin = jest.fn();
const mockGetCurrentUser = jest.fn();

jest.mock('@/shared/lib/client', () => ({
  login: (...args: unknown[]) => mockLogin(...args),
  getCurrentUser: () => mockGetCurrentUser(),
  AUTH_ERRORS: {
    EMAIL_ALREADY_TAKEN: 'EMAIL_ALREADY_TAKEN',
    EMAIL_NEEDS_CONFIRMATION: 'EMAIL_NEEDS_CONFIRMATION',
  },
}));
```

Set `mockGetCurrentUser.mockResolvedValue(null)` in `beforeEach` so unauthenticated is the default; opt into the authenticated case per test.

### Feature content readers

For a page with a feature-owned content reader, mock the reader at the component
boundary and supply a small, predictable fixture:

```tsx
const mockReadCareersPage = jest.fn();
jest.mock('@/features/careers/lib/careers-page', () => ({
  readCareersPage: () => mockReadCareersPage(),
  partitionCareerListings: (listings: unknown[]) => ({ open: listings, closed: [] }),
}));
```

### Server (async) components

Server components like
[`src/features/recruitment/pages/admin.tsx`](../../client/src/features/recruitment/pages/admin.tsx)
(re-exported as the shell at `src/app/(frontend)/admin/page.tsx`) are `async function`s
that `await requireAdmin("analytics")` (or another guard from `@/shared/lib/server`,
which calls `redirect()` internally when the check fails). Test them by:

1. Mocking the Supabase call the guard makes, and `redirect`, so you can
   assert the redirect path without a real database.
2. Calling the page directly and rendering the resolved JSX.

```tsx
import { render, screen } from '@testing-library/react';

const mockRedirect = jest.fn((path: string) => {
  throw new Error(`__REDIRECT__:${path}`);
});

jest.mock('next/navigation', () => ({
  redirect: (path: string) => mockRedirect(path),
}));

const mockGetUser = jest.fn();
const mockSingle = jest.fn();
const mockEq = jest.fn(() => ({ single: mockSingle }));
const mockSelect = jest.fn(() => ({ eq: mockEq }));
const mockFrom = jest.fn(() => ({ select: mockSelect }));

jest.mock('@/shared/lib/supabase/server', () => ({
  createClient: jest.fn(async () => ({
    auth: { getUser: () => mockGetUser() },
    from: mockFrom,
  })),
}));

jest.mock('@/shared/lib/auth/misty-membership', () => ({
  getMistyCmsAccess: async () => ({ userId: 'u1', roles: ['analytics'] }),
}));

// Keep the real guards and isolate them from unrelated server dependencies.
jest.mock('@/shared/lib/server', () => jest.requireActual('@/shared/lib/auth/guards'));

jest.mock('@/features/recruitment/components/AddCalendly', () =>
  function CalendarStub() { return null; }
);
jest.mock('@/features/recruitment/components/AdminPageClient', () =>
  function DashboardStub() { return <div data-testid="admin-client" />; }
);

import AdminPage from '@/app/(frontend)/admin/page';

it('redirects a signed-out visitor', async () => {
  mockGetUser.mockResolvedValue({ data: { user: null } });
  await expect(AdminPage()).rejects.toThrow('__REDIRECT__:/auth');
});

it('renders the dashboard for an analytics grantee', async () => {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
  mockSingle.mockResolvedValue({ data: { id: 'u1' }, error: null });
  render(await AdminPage());
  expect(screen.getByTestId('admin-client')).toBeInTheDocument();
});
```

### Optional environment variables

[`eigenai.test.tsx`](../../client/tests/unit/pages/eigenai.test.tsx) temporarily
removes `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` and checks that the venue still links
to directions without rendering an iframe. Save the original value and restore
it in `finally`, deleting the variable again if it was originally absent.

### ESM-only third-party libraries

`react-chrono`, `keen-slider`, `framer-motion`, etc. ship as ESM and may fail to transform under Jest. Mock them to thin stubs:

```tsx
jest.mock('react-chrono', () => ({
  Chrono: ({ items }: { items: Array<{ title?: string }> }) => (
    <div data-testid="chrono">{items.length}</div>
  ),
}));
```

## Querying conventions

Choose queries that express the behavior under test without coupling it to
mutable copy or styling. Useful options include:

1. Semantic roles and state (`getByRole('alert')`, `aria-expanded`) when the
   role or state is the behavior being validated.
2. Stable form attributes (`#email`, `[name="password"]`,
   `button[type="submit"]`) for interactions whose labels may change.
3. Stable destinations (`a[href="/profile"]`) for navigation behavior.
4. `getByTestId` for mocked child boundaries and state that has no suitable
   semantic selector.

Avoid `getByText`, heading names, placeholders, class selectors, and style
matchers when they only encode current content or presentation. Fixture values
may still be asserted when they prove filtering, ordering, or data propagation;
prefer exposing fixture identity through a mock attribute instead of rendering
and matching its text.

For asynchronous UI (after `useEffect` fetches), prefer `findBy*` and `waitFor`:

```tsx
await waitFor(() => expect(mockFetch).toHaveBeenCalled());
```

## What page tests should cover

Add a page test only when the page has meaningful behavior to protect, such as:

- **Data handling** — fetched or fixture data is filtered, ordered, transformed,
  or passed to a boundary correctly.
- **User interactions** — click, type, submit, toggle. One assertion per interaction is enough.
- **Navigation and access control** — redirects, destination URLs, permissions,
  and authenticated/unauthenticated branches.
- **Accessibility contracts** — semantic roles, focus management, keyboard
  behavior, and ARIA state (without pinning mutable label copy).
- **Async and error behavior** — loading transitions, failures, retries, and
  empty data only when asserting behavior rather than the wording shown.

Static pages do not need a test merely to prove their current sections, copy,
or card counts render. Bias toward few high-signal tests per page over
exhaustive coverage. Each test should fail for exactly one behavioral reason.

## Reference: existing examples

When in doubt, copy the closest existing test:

| If your page… | Look at… |
| --- | --- |
| is a client component that fetches on mount | [`blog.test.tsx`](../../client/tests/unit/pages/blog.test.tsx), [`events.test.tsx`](../../client/tests/unit/pages/events.test.tsx) |
| has a form with validation | [`apply.test.tsx`](../../client/tests/unit/pages/apply.test.tsx), [`reset-password.test.tsx`](../../client/tests/unit/pages/reset-password.test.tsx), [`auth.test.tsx`](../../client/tests/unit/pages/auth.test.tsx) |
| is auth-gated and redirects | [`dashboard.test.tsx`](../../client/tests/unit/pages/dashboard.test.tsx), [`profile.test.tsx`](../../client/tests/unit/pages/profile.test.tsx) |
| is an async server component | [`admin.test.tsx`](../../client/tests/unit/pages/admin.test.tsx) |
| uses a dynamic route param | [`applicants-profile.test.tsx`](../../client/tests/unit/pages/applicants-profile.test.tsx) |
| handles a missing optional env var | [`eigenai.test.tsx`](../../client/tests/unit/pages/eigenai.test.tsx) |
| has a tabbed/modal interaction | [`ai2.test.tsx`](../../client/tests/unit/pages/ai2.test.tsx), [`ml-fundamentals.test.tsx`](../../client/tests/unit/pages/ml-fundamentals.test.tsx) |

## CI

[CI](../../.github/workflows/ci.yml) runs Jest on PRs targeting `main`, pushes
to `main` and merge groups. It also runs the separate Node tests for the
[database target guard](../../scripts/verify-database-target.test.mjs)
before the build. Run those from `client/` with
`node --test ../scripts/verify-database-target.test.mjs`.

## Troubleshooting

- **`Cannot find module '@/…'`** — check the path under `client/src/`, including the route group and filename case. Confirm `moduleNameMapper` in `jest.config.js` still maps `@/` to `src/`.
- **`Found multiple elements`** — use a stable form attribute, destination, ARIA state, or mocked-boundary test ID that identifies the behavior without pinning page copy.
- **`Unable to fire a "change" event - please provide a DOM element`** — your DOM lookup returned `null`. Prefer `container.querySelector('#id')` or a stable input `name` over text and `parentElement` chains.
- **`act()` warnings** — await user interactions, then use `findBy*` or `waitFor` to observe the resulting state.
- **A third-party module fails to parse** — it is probably ESM-only. Mock it with `jest.mock('package-name', () => ({ … }))`.
