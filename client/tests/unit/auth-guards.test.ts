const mockRedirect = jest.fn((path: string) => {
  throw new Error(`__REDIRECT__:${path}`);
});

jest.mock('next/navigation', () => ({
  redirect: (path: string) => mockRedirect(path),
}));

const mockRecruitment = jest.fn();
const mockCms = jest.fn();
const mockRecruitmentStatus = jest.fn();
jest.mock('@/shared/lib/auth/misty-membership', () => ({
  getMistyRecruitmentAccess: () => mockRecruitment(),
  getMistyRecruitmentStatus: () => mockRecruitmentStatus(),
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

import {
  getAdminUser,
  getCurrentUser,
  getPositionsAccess,
  requireAdmin,
  requireUser,
} from '@/shared/lib/server';

const signedOut = () => mockGetUser.mockResolvedValue({ data: { user: null } });

const signedInAs = (profile: Record<string, unknown> | null, error: unknown = null) => {
  mockGetUser.mockResolvedValue({ data: { user: { id: 'u1' } } });
  mockSingle.mockResolvedValue({ data: profile, error });
};

describe('auth guards', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('denies a legacy admin without Misty grants, including the page guard', async () => {
    signedInAs({ id: 'u1', admin: true });
    mockRecruitment.mockResolvedValue(null);
    mockCms.mockResolvedValue({ userId: 'u1', roles: ['careers'] });
    await expect(getAdminUser('review')).resolves.toBeNull();
    await expect(getAdminUser('analytics')).resolves.toBeNull();
    await expect(requireAdmin('review')).rejects.toThrow('__REDIRECT__:/auth');
  });

  it('keeps posting management, review and analytics independent', async () => {
    signedInAs({ id: 'u1' });
    mockRecruitment.mockResolvedValue({ userId: 'u1', review: ['a'], managePostings: [] });
    await expect(requireAdmin('review')).resolves.toMatchObject({ id: 'u1', departmentIds: ['a'] });
    await expect(getAdminUser('managePostings')).resolves.toBeNull();
    mockCms.mockResolvedValue({ userId: 'u1', roles: ['analytics'] });
    await expect(requireAdmin('analytics')).resolves.toMatchObject({ id: 'u1' });
    mockRecruitment.mockResolvedValue({ userId: 'u1', review: [], managePostings: ['b'] });
    await expect(getAdminUser('review')).resolves.toBeNull();
    await expect(getAdminUser('managePostings')).resolves.toMatchObject({ departmentIds: ['b'] });
  });

  it('refuses grants from a different session', async () => {
    signedInAs({ id: 'u1' });
    mockRecruitment.mockResolvedValue({ userId: 'u2', review: ['a'], managePostings: [] });
    await expect(getAdminUser('review')).resolves.toBeNull();
  });

  it.each(['review', 'managePostings'])('accepts %s for Positions only for the verified profile', async (permission) => {
    const grants = { userId: 'u1', review: [], managePostings: [], [permission]: ['d'] };
    mockRecruitmentStatus.mockResolvedValue({ status: 'granted', grants });
    signedInAs({ id: 'u1' });
    await expect(getPositionsAccess()).resolves.toEqual({ status: 'granted', userId: 'u1' });
    expect(mockRecruitmentStatus).toHaveBeenCalledTimes(1);
    mockRecruitmentStatus.mockResolvedValue({ status: 'granted', grants: { ...grants, userId: 'u2' } });
    await expect(getPositionsAccess()).resolves.toEqual({ status: 'profile' });
  });

  describe('getCurrentUser', () => {
    it('returns null when nobody is signed in', async () => {
      signedOut();
      await expect(getCurrentUser()).resolves.toBeNull();
    });

    it('returns the profile of a signed-in non-admin', async () => {
      signedInAs({ id: 'u1' });
      await expect(getCurrentUser()).resolves.toEqual({ id: 'u1' });
    });
  });

  describe('requireUser', () => {
    it('redirects to /auth when nobody is signed in', async () => {
      signedOut();
      await expect(requireUser()).rejects.toThrow('__REDIRECT__:/auth');
    });

    it('allows a signed-in non-admin through', async () => {
      signedInAs({ id: 'u1' });
      await expect(requireUser()).resolves.toEqual({ id: 'u1' });
    });
  });
});
