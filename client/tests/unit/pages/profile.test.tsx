import { render, screen, waitFor } from '@testing-library/react';

const mockPush = jest.fn();
const mockGetCurrentUser = jest.fn();
const mockGetCurrentUserProfile = jest.fn();
const mockLogout = jest.fn();
const mockEvaluateFlag = jest.fn();

jest.mock('next/server', () => ({ connection: jest.fn() }));
jest.mock('@/shared/lib/flags/server', () => ({
  evaluateFlag: (key: string) => mockEvaluateFlag(key),
}));
const mockGetAdminUser = jest.fn();
jest.mock('@/shared/lib/server', () => ({
  ...jest.requireActual('@/shared/lib/flags/misty'),
  getAdminUser: (permission: string) => mockGetAdminUser(permission),
}));

jest.mock('@/features/members/components/profile/MistyAccountCard', () => ({
  __esModule: true,
  default: () => <section aria-label="Misty account" />,
}));

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@/shared/lib/client', () => ({
  getCurrentUser: () => mockGetCurrentUser(),
  logout: () => mockLogout(),
  getCurrentUserProfile: () => mockGetCurrentUserProfile(),
}));

jest.mock('@/features/members/components/profile/ProfileCard', () => ({
  __esModule: true,
  default: ({ userProfile }: { userProfile: { name: string } }) => (
    <div data-testid="profile-card">{userProfile.name}</div>
  ),
}));

jest.mock('@/features/members/components/profile/ProfileEditForm', () => ({
  __esModule: true,
  default: () => <div data-testid="profile-edit-form" />,
}));

jest.mock('@/features/members/components/profile/SocialCard', () => ({
  __esModule: true,
  default: () => <div data-testid="social-card" />,
}));

jest.mock('@/features/members/components/profile/QRCodeCard', () => ({
  __esModule: true,
  default: () => <div data-testid="qr-card" />,
}));

jest.mock('@/features/members/components/profile/ResumeCard', () => ({
  __esModule: true,
  default: () => <div data-testid="resume-card" />,
}));

jest.mock('@/features/members/components/profile/AdminCard', () => ({
  __esModule: true,
  default: () => <div data-testid="admin-card" />,
}));

import ProfilePage from '@/app/(frontend)/profile/page';

describe('Profile Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAdminUser.mockResolvedValue(null);
    mockEvaluateFlag.mockResolvedValue(false);
  });

  it('redirects to /auth if no user is authenticated', async () => {
    mockGetCurrentUser.mockResolvedValue(null);
    render(await ProfilePage());
    await waitFor(() => expect(mockPush).toHaveBeenCalledWith('/auth'));
  });

  it('renders profile cards once data has loaded', async () => {
    mockGetCurrentUser.mockResolvedValue({ id: '1', email: 'a@b.com' });
    mockGetCurrentUserProfile.mockResolvedValue({
      id: '1',
      name: 'Jane',
      admin: true,
      linkedin: 'jd',
      github: 'jd',
      twitter: 'jd',
      year: 2026,
    });
    render(await ProfilePage());

    expect(await screen.findByTestId('profile-card')).toBeInTheDocument();
    expect(screen.getByTestId('social-card')).toBeInTheDocument();
    expect(screen.getByTestId('resume-card')).toBeInTheDocument();
    expect(screen.getByTestId('qr-card')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-card')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Misty account' })).not.toBeInTheDocument();
  });

  it('renders the AdminCard for the current Misty analytics grantee', async () => {
    mockGetCurrentUser.mockResolvedValue({ id: '1' });
    mockGetAdminUser.mockImplementation(async (permission) => permission === 'analytics' ? { id: '1' } : null);
    mockGetCurrentUserProfile.mockResolvedValue({ id: '1', name: 'Editor' });
    render(await ProfilePage());
    expect(await screen.findByTestId('admin-card')).toBeInTheDocument();
  });

  it.each(['MISTMatch', 'CMS-Access'])('shows the Misty card with only %s enabled', async (enabled) => {
    mockEvaluateFlag.mockImplementation(async (flag: string) => flag === enabled);
    mockGetCurrentUser.mockResolvedValue({ id: '1' });
    mockGetCurrentUserProfile.mockResolvedValue({ id: '1', name: 'Jane' });
    render(await ProfilePage());

    expect(await screen.findByRole('region', { name: 'Misty account' })).toBeInTheDocument();
  });

});
