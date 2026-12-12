import { render } from '@testing-library/react';

const mockReadCareersPage = jest.fn();
const mockPartitionCareerListings = jest.fn();
const mockIsWebRedesignEnabled = jest.fn();
jest.mock('@/features/careers/lib/careers-page', () => ({
  partitionCareerListings: (...args: unknown[]) => mockPartitionCareerListings(...args),
  readCareersPage: () => mockReadCareersPage(),
}));
jest.mock('@/shared/lib/server', () => ({
  isWebRedesignEnabled: () => mockIsWebRedesignEnabled(),
}));
jest.mock('@/shared/ui/fluted-glass-background', () => ({
  FlutedGlassBackground: () => <div data-testid="careers-glass-backdrop" />,
}));

import CareersPage from '@/app/(frontend)/careers/page';

describe('Careers Page', () => {
  beforeEach(() => {
    mockReadCareersPage.mockClear();
    mockIsWebRedesignEnabled.mockClear();
    mockIsWebRedesignEnabled.mockResolvedValue(true);
    mockPartitionCareerListings.mockImplementation((listings: unknown[]) => ({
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

  it('links each position to its application URL', async () => {
    const { container, getByRole } = render(await CareersPage());
    const applyLinks = container.querySelectorAll('a[href^="https://apply.example.com/"]');

    expect(applyLinks).toHaveLength(2);
    expect(applyLinks[0]).toHaveAttribute('href', 'https://apply.example.com/1');
    expect(applyLinks[0]).toHaveAttribute('target', '_blank');
    expect(applyLinks[0]).toHaveAttribute('rel', 'noopener noreferrer');
    expect(applyLinks[1]).toHaveAttribute('href', 'https://apply.example.com/2');
    expect(getByRole('heading', { name: 'Careers' })).toBeInTheDocument();
    expect(getByRole('heading', { name: 'Open Positions' })).toBeInTheDocument();
    const researcher = getByRole('heading', { name: 'ML Researcher' }).closest('.position-card');
    expect(researcher?.querySelector('.position-details')).not.toHaveTextContent('•');
  });

  it('keeps the existing Careers page when Web-Redesign is disabled', async () => {
    mockIsWebRedesignEnabled.mockResolvedValue(false);

    const { container, getByRole } = render(await CareersPage());

    expect(container.querySelector('.careers-legacy')).toBeInTheDocument();
    expect(getByRole('heading', { name: 'Careers' })).toBeInTheDocument();
    expect(container.querySelectorAll('.careers-legacy .position-card')).toHaveLength(2);
    expect(mockReadCareersPage).not.toHaveBeenCalled();
  });

  it('reads and renders the redesigned Careers page when Web-Redesign is enabled', async () => {
    const { container, getByRole, getByText } = render(await CareersPage());

    expect(mockReadCareersPage).toHaveBeenCalledTimes(1);
    expect(mockIsWebRedesignEnabled).toHaveBeenCalledTimes(1);
    expect(container.querySelectorAll('.careers-department-card')).toHaveLength(10);
    expect(container.querySelectorAll('.careers-department-card__destination')).toHaveLength(10);
    expect(container.querySelectorAll('.careers-department-card a')).toHaveLength(0);
    expect(getByText('Registration link: TBD')).toBeInTheDocument();
    expect(getByRole('heading', { name: 'Frequently Asked Questions' })).toBeInTheDocument();
    expect(getByText('FAQ content: TBD')).toBeInTheDocument();
    expect(container.querySelectorAll('.careers-timeline__list dd')).toHaveLength(2);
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
    mockPartitionCareerListings.mockReturnValueOnce({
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
    expect(getByRole('link', { name: 'Apply for Product Designer' })).toHaveAttribute(
      'href',
      'https://apply.example.com/3',
    );
  });
});
