import { render, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockReadCareersPage = jest.fn();
const mockReadCareerListings = jest.fn();
const mockIsWebRedesignEnabled = jest.fn();
const mockRecruitment = jest.fn();
const mockReadSiteSocialLinks = jest.fn();
jest.mock('@/features/careers/lib/careers-page', () => ({
  readCareerListings: (...args: unknown[]) => mockReadCareerListings(...args),
  readCareersPage: () => mockReadCareersPage(),
}));
jest.mock('@/features/careers/lib/careers-content', () => ({
  ...jest.requireActual('@/features/careers/lib/careers-content'),
  careerDepartments: [
    { name: 'Linked team', icon: () => null, href: '/example-team' },
    { name: 'Unlinked team', icon: () => null },
  ],
}));
jest.mock('@/shared/lib/server', () => ({
  isWebRedesignEnabled: () => mockIsWebRedesignEnabled(),
  isRecruitmentPreviewEnabled: () => mockRecruitment(),
  readSiteSocialLinks: () => mockReadSiteSocialLinks(),
}));
jest.mock('@/shared/ui/fluted-glass-background', () => ({
  FlutedGlassBackground: () => <div data-testid="careers-glass-backdrop" />,
}));

import CareersPage from '@/app/(frontend)/careers/page';

describe('Careers Page', () => {
  beforeEach(() => {
    mockReadCareersPage.mockClear();
    mockRecruitment.mockResolvedValue(false);
    mockIsWebRedesignEnabled.mockClear();
    mockIsWebRedesignEnabled.mockResolvedValue(true);
    mockReadSiteSocialLinks.mockResolvedValue([]);
    mockReadCareerListings.mockImplementation((listings: unknown[]) => ({
      open: listings,
      closed: [],
    }));
    mockReadCareersPage.mockResolvedValue({
      introduction: { heading: 'Careers', description: 'Join UTMIST' },
      careerListings: [
        {
          id: 1,
          title: 'Software Engineer',
          department: 'Engineering',
          division: 'AI',
          applicationUrl: 'https://apply.example.com/1',
        },
        {
          id: 2,
          title: 'ML Researcher',
          department: 'Research',
          applicationUrl: 'https://apply.example.com/2',
        },
      ],
    });
  });

  it('links the membership note to the Discord entry in Site settings', async () => {
    mockReadSiteSocialLinks.mockResolvedValueOnce([
      { label: 'GitHub', url: 'https://github.com/UTMIST' },
      { label: 'DISCORD', url: 'https://discord.com/invite/new-invite' },
    ]);
    const { getByRole } = render(await CareersPage());
    expect(getByRole('link', { name: 'joining our Discord server' }))
      .toHaveAttribute('href', 'https://discord.com/invite/new-invite');
  });

  it('keeps the membership note when Site settings has no Discord link', async () => {
    const { getByText, queryByRole } = render(await CareersPage());
    expect(getByText(/as a general member/)).toBeInTheDocument();
    expect(queryByRole('link', { name: 'joining our Discord server' })).not.toBeInTheDocument();
  });

  it('keeps unavailable listings separate from an empty catalog', async () => {
    mockReadCareerListings.mockResolvedValueOnce(null);
    const { getByRole, queryByRole } = render(await CareersPage());
    expect(getByRole('alert')).toBeInTheDocument();
    expect(queryByRole('link', { name: /Apply for/ })).not.toBeInTheDocument();
  });

  it('uses the recruitment catalog with only MISTMatch enabled', async () => {
    mockRecruitment.mockResolvedValue(true);
    mockIsWebRedesignEnabled.mockResolvedValue(false);
    const closesAt = '2027-01-15T12:00:00Z';
    mockReadCareerListings.mockReturnValueOnce({
      open: [
        { id: 'lead', title: 'Team lead', department: 'Engineering', applicationUrl: '/apply/engineering/team-lead', closesAt },
        { id: 'research', title: 'Study group', department: 'Academics', applicationUrl: '/apply/academics/study-group', closesAt },
      ],
      closed: [],
    });
    const { getByRole, container } = render(await CareersPage());
    expect(mockReadCareerListings).toHaveBeenLastCalledWith(expect.any(Array), true);
    expect(getByRole('link', { name: 'Apply for Team lead' })).toHaveAttribute('href', '/apply/engineering/team-lead');
    expect(getByRole('link', { name: 'Apply for Study group' })).toHaveAttribute('href', '/apply/academics/study-group');
    expect(container.querySelectorAll(`time[datetime="${closesAt}"]`)).toHaveLength(2);
  });

  it('links each position to its application URL', async () => {
    const { container, getByRole } = render(await CareersPage());
    const applyLinks = container.querySelectorAll('a[href^="https://apply.example.com/"]');

    expect(applyLinks).toHaveLength(2);
    expect(applyLinks[0]).toHaveAttribute('href', 'https://apply.example.com/1');
    expect(applyLinks[0]).toHaveAttribute('target', '_blank');
    expect(applyLinks[0]).toHaveAttribute('rel', 'noopener noreferrer');
    expect(applyLinks[0]).toHaveAccessibleName('Apply for Software Engineer (opens in a new tab)');
    expect(applyLinks[1]).toHaveAttribute('href', 'https://apply.example.com/2');
    expect(getByRole('heading', { name: 'Careers' })).toBeInTheDocument();
    const engineer = getByRole('heading', { name: 'Software Engineer' }).closest('article');
    const researcher = getByRole('heading', { name: 'ML Researcher' }).closest('article');
    expect(engineer).toHaveTextContent('AI');
    expect(researcher).toHaveTextContent('Research');
    expect(researcher).not.toHaveTextContent('AI');
  });

  it('keeps the existing Careers page when Web-Redesign is disabled', async () => {
    mockIsWebRedesignEnabled.mockResolvedValue(false);

    const { queryByTestId, container } = render(await CareersPage());
    expect(queryByTestId('careers-glass-backdrop')).not.toBeInTheDocument();
    expect(container.querySelector('#open-positions')).toHaveAccessibleName('Open Positions');
    expect(container.querySelector('article a[target="_blank"]')).toBeInTheDocument();
    expect(mockReadCareersPage).not.toHaveBeenCalled();
  });

  it('reads and renders the redesigned Careers page when Web-Redesign is enabled', async () => {
    const { getByTestId, container } = render(await CareersPage());

    expect(mockReadCareersPage).toHaveBeenCalledTimes(1);
    expect(mockIsWebRedesignEnabled).toHaveBeenCalledTimes(1);
    expect(getByTestId('careers-glass-backdrop')).toBeInTheDocument();
    expect(container.querySelector('a[href="#open-positions"]')).toBeInTheDocument();
    const positions = container.querySelector('#open-positions');
    expect(positions).toHaveAttribute('tabindex', '-1');
    expect(positions).toContainElement(container.querySelector('a[href="https://apply.example.com/1"]'));
  });

  it('only offers department navigation when a destination exists', async () => {
    const { getByRole } = render(await CareersPage());
    const linked = getByRole('heading', { name: 'Linked team' }).closest('article');
    const unlinked = getByRole('heading', { name: 'Unlinked team' }).closest('article');
    expect(linked?.querySelector('a')).toHaveAttribute('href', '/example-team');
    expect(unlinked?.querySelector('a')).toBeNull();
  });

  it('lists academic roles with other openings and applies and clears filters', async () => {
    const user = userEvent.setup();
    mockReadCareersPage.mockResolvedValueOnce({
      introduction: { heading: 'Careers', description: 'Join UTMIST' },
      careerListings: [
        { id: 1, title: 'Study group', department: 'Academics', applicationUrl: 'https://apply.example.com/study' },
        { id: 2, title: 'Team lead', department: 'Engineering', applicationUrl: 'https://apply.example.com/lead' },
      ],
    });
    const { getByRole, queryByRole } = render(await CareersPage());
    const positions = within(getByRole('region', { name: 'Open Positions' }));
    expect(queryByRole('heading', { name: 'Academic Opportunities' })).not.toBeInTheDocument();
    expect(positions.getAllByRole('link', { name: /^Apply for/ })).toHaveLength(2);

    await user.selectOptions(positions.getByRole('combobox', { name: 'Department' }), 'Academics');
    const title = positions.getByRole('combobox', { name: 'Position' });
    expect(within(title).queryByRole('option', { name: 'Team lead' })).not.toBeInTheDocument();
    await user.selectOptions(title, 'Study group');
    expect(positions.getAllByRole('link', { name: /^Apply for/ })).toHaveLength(2);
    await user.click(positions.getByRole('button', { name: 'Apply filters' }));
    expect(positions.getByRole('link', { name: /Study group/ })).toBeInTheDocument();
    expect(positions.queryByRole('link', { name: /Team lead/ })).not.toBeInTheDocument();

    await user.click(positions.getByRole('button', { name: 'Clear all' }));
    expect(positions.getAllByRole('link', { name: /^Apply for/ })).toHaveLength(2);
    expect(title).toHaveValue('');

    await user.selectOptions(title, 'Team lead');
    await user.click(positions.getByRole('button', { name: 'Apply filters' }));
    expect(positions.getByRole('link', { name: /Team lead/ })).toBeInTheDocument();
    expect(positions.queryByRole('link', { name: /Study group/ })).not.toBeInTheDocument();
  });

  it('sorts by deadline or title and keeps undated positions after dated ones', async () => {
    const user = userEvent.setup();
    mockReadCareerListings.mockReturnValueOnce({
      open: [
        { id: 1, title: 'Team lead', department: 'Engineering', applicationUrl: 'https://apply.example.com/lead', closesAt: '2027-02-15T12:00:00Z' },
        { id: 2, title: 'Study group', department: 'Academics', applicationUrl: 'https://apply.example.com/study', closesAt: '2027-01-15T12:00:00Z' },
        { id: 3, title: 'Analyst', department: 'Engineering', applicationUrl: 'https://apply.example.com/analyst' },
      ],
      closed: [],
    });
    const { getByRole } = render(await CareersPage());
    const positions = within(getByRole('region', { name: 'Open Positions' }));
    const sort = positions.getByRole('combobox', { name: 'Sort positions' });
    const titles = () => positions.getAllByRole('article').map((article) => within(article).getByRole('heading').textContent);

    await user.selectOptions(sort, within(sort).getByRole('option', { name: 'Due date (ascending)' }));
    expect(titles()).toEqual(['Study group', 'Team lead', 'Analyst']);
    await user.selectOptions(sort, within(sort).getByRole('option', { name: 'Due date (descending)' }));
    expect(titles()).toEqual(['Team lead', 'Study group', 'Analyst']);
    await user.selectOptions(sort, 'alphabetical');
    expect(titles()).toEqual(['Analyst', 'Study group', 'Team lead']);
  });

  it('starts published FAQs collapsed and puts them in the same disclosure group', async () => {
    const user = userEvent.setup();
    mockReadCareersPage.mockResolvedValueOnce({
      introduction: { heading: 'Careers', description: 'Join UTMIST' },
      careerListings: [],
      faq: [
        { question: 'First question', answer: 'First answer' },
        { question: 'Second question', answer: 'Second answer' },
      ],
    });
    const { getByText } = render(await CareersPage());
    const firstAnswer = getByText('First answer');
    const secondAnswer = getByText('Second answer');
    expect(firstAnswer).not.toBeVisible();
    expect(secondAnswer).not.toBeVisible();

    const firstQuestion = getByText('First question');
    const secondQuestion = getByText('Second question');
    expect(firstQuestion.closest('details')).toHaveAttribute('name', 'careers-faq');
    expect(secondQuestion.closest('details')).toHaveAttribute('name', 'careers-faq');

    await user.click(firstQuestion);
    expect(firstAnswer).toBeVisible();
    await user.click(firstQuestion);
    expect(firstAnswer).not.toBeVisible();
  });

  it('lets visitors pause and resume the photo carousel', async () => {
    const user = userEvent.setup();
    const { getByRole } = render(await CareersPage());
    const toggle = getByRole('button', { name: /pause photo carousel/i });
    await user.click(toggle);
    expect(toggle).toHaveAccessibleName(/resume photo carousel/i);
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAccessibleName(/pause photo carousel/i);
  });

  it('renders the open-positions empty state when no positions are available', async () => {
    mockReadCareersPage.mockResolvedValue({
      introduction: { heading: 'Careers', description: 'Join UTMIST' },
      careerListings: [],
    });

    const { getByText, queryByRole } = render(await CareersPage());

    expect(getByText('No positions are open right now. Please check back soon.')).toBeInTheDocument();
    expect(queryByRole('heading', { name: 'Closed Positions' })).not.toBeInTheDocument();
  });

  it('keeps closed positions visible with their configured application link', async () => {
    mockReadCareerListings.mockReturnValueOnce({
      open: [],
      closed: [
        {
          id: 3,
          title: 'Product Designer',
          department: 'Content',
          applicationUrl: 'https://apply.example.com/3',
        },
      ],
    });

    const { getByRole, getByText } = render(await CareersPage());

    expect(getByRole('heading', { name: 'Closed Positions' })).toBeInTheDocument();
    expect(getByText('Closed')).toBeInTheDocument();
    const link = getByRole('link', { name: /Product Designer/ });
    expect(link).toHaveAttribute('href', 'https://apply.example.com/3');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
