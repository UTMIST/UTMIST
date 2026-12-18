import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockReadCareersPage = jest.fn();
const mockReadCareerListings = jest.fn();
const mockIsWebRedesignEnabled = jest.fn();
const mockRecruitment = jest.fn();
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

  it('keeps unavailable listings separate from an empty catalog', async () => {
    mockReadCareerListings.mockResolvedValueOnce(null);
    const { getByRole, queryByRole } = render(await CareersPage());
    expect(getByRole('alert')).toBeInTheDocument();
    expect(queryByRole('link', { name: /Apply for/ })).not.toBeInTheDocument();
  });

  it('uses the recruitment catalog with only MISTMatch enabled', async () => {
    mockRecruitment.mockResolvedValue(true);
    mockIsWebRedesignEnabled.mockResolvedValue(false);
    render(await CareersPage());
    expect(mockReadCareerListings).toHaveBeenLastCalledWith(expect.any(Array), true);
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

  it('separates academic opportunities from other openings without repeating any listing', async () => {
    mockReadCareersPage.mockResolvedValueOnce({
      introduction: { heading: 'Careers', description: 'Join UTMIST' },
      careerListings: [
        { id: 1, title: 'Study group', department: 'Academics', applicationUrl: 'https://apply.example.com/study' },
        { id: 2, title: 'Team lead', department: 'Engineering', applicationUrl: 'https://apply.example.com/lead' },
      ],
    });
    const { container } = render(await CareersPage());
    const links = container.querySelectorAll('a[href^="https://apply.example.com/"]');
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveAttribute('href', 'https://apply.example.com/lead');
    expect(links[1]).toHaveAttribute('href', 'https://apply.example.com/study');
    expect(links[0].closest('section')).not.toBe(links[1].closest('section'));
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
