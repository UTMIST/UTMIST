import { render, screen } from '@testing-library/react';

const mockRedirect = jest.fn((path: string) => {
  throw new Error(`__REDIRECT__:${path}`);
});

jest.mock('next/navigation', () => ({
  redirect: (path: string) => mockRedirect(path),
}));

const mockCms = jest.fn();
jest.mock('@/shared/lib/auth/misty-membership', () => ({
  getMistyCmsAccess: () => mockCms(),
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

// The `@/shared/lib/server` barrel also re-exports `./supabase/middleware` and
// `./storage/google-drive`, which pull in `@supabase/ssr`'s realtime client and
// `googleapis`. Jest can't parse those transitively, so replace the barrel with
// the real guards implementation (using the mock above) instead of loading it.
jest.mock('@/shared/lib/server', () => jest.requireActual('@/shared/lib/auth/guards'));

jest.mock('@/features/recruitment/components/AdminPageClient', () => ({
  __esModule: true,
  default: () => <div data-testid="admin-client">Admin Client</div>,
}));

jest.mock('@/features/recruitment/components/AddCalendly', () => ({
  __esModule: true,
  default: ({ userId, calendly }: { userId: string; calendly: string }) => (
    <div data-testid="add-calendly" data-user-id={userId} data-calendly={calendly} />
  ),
}));

import AdminPage from '@/app/(frontend)/admin/page';

describe('Admin Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCms.mockResolvedValue(null);
  });

  it('redirects to /auth when there is no logged-in user', async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });
    await expect(AdminPage()).rejects.toThrow('__REDIRECT__:/auth');
    expect(mockRedirect).toHaveBeenCalledWith('/auth');
  });

  it('redirects to /auth when the user lacks the analytics grant', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({ data: { id: 'u1', admin: true }, error: null });
    await expect(AdminPage()).rejects.toThrow('__REDIRECT__:/auth');
  });

  it('redirects when the database query returns an error', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({ data: null, error: { message: 'fail' } });
    await expect(AdminPage()).rejects.toThrow('__REDIRECT__:/auth');
  });

  it('renders the admin client and calendly form for admin users', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
    mockSingle.mockResolvedValue({
      data: { id: 'u1', calendly: 'https://calendly.com/me' },
      error: null,
    });

    mockCms.mockResolvedValue({ userId: (await mockGetUser()).data.user.id, roles: ['analytics'] });
    const node = await AdminPage();
    render(node);

    expect(screen.getByTestId('admin-client')).toBeInTheDocument();
    expect(screen.getByTestId('add-calendly')).toHaveAttribute('data-user-id', 'u1');
    expect(screen.getByTestId('add-calendly')).toHaveAttribute(
      'data-calendly',
      'https://calendly.com/me'
    );
  });

  it('passes an empty calendly string when one is not present in the user row', async () => {
    mockGetUser.mockResolvedValue({ data: { user: { id: 'u2' } } });
    mockSingle.mockResolvedValue({
      data: { id: 'u2', calendly: null },
      error: null,
    });

    mockCms.mockResolvedValue({ userId: (await mockGetUser()).data.user.id, roles: ['analytics'] });
    const node = await AdminPage();
    render(node);

    expect(screen.getByTestId('add-calendly')).toHaveAttribute('data-user-id', 'u2');
    expect(screen.getByTestId('add-calendly')).toHaveAttribute('data-calendly', '');
  });
});
