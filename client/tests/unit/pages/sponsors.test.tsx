import { fireEvent, render, screen, within } from '@testing-library/react';
import { SPONSORS_DISPLAY_LIMIT, sponsorsPageSchema } from '@/shared/lib';
import staticContent from '@/features/public-site/data/sponsors-redesign.json';

const mockRedesign = jest.fn();
const mockReadSponsors = jest.fn();
const mockReadLegacySponsors = jest.fn();

jest.mock('@/shared/lib/server', () => ({
  isWebRedesignEnabled: () => mockRedesign(),
}));
jest.mock('@/features/public-site/lib/sponsors-page', () => ({
  readSponsorsPage: () => mockReadSponsors(),
  readLegacySponsorsPage: () => mockReadLegacySponsors(),
}));
jest.mock('@/shared/ui/fluted-glass-background', () => ({ FlutedGlassBackground: () => null }));

jest.mock('@/shared/ui/heroSection', () => ({
  __esModule: true,
  default: ({ title }: { title: string }) => <div data-testid="hero">{title}</div>,
}));

jest.mock('@/features/public-site/components/cards/sponsor-card', () => ({
  __esModule: true,
  default: ({ category, price }: { category: string; price: string }) => (
    <div data-testid="sponsor-card">
      <h3>{category}</h3>
      <span>{price}</span>
    </div>
  ),
}));

jest.mock('@/features/public-site/components/cards/contact-us-card', () => ({
  __esModule: true,
  default: ({ heading, description, destination }: { heading: string; description: string; destination: string }) => (
    <div data-testid="contact-us-card">{heading} {description} {destination}</div>
  ),
}));

jest.mock('@/assets/sponsors.json', () => [
  { category: 'Gold', price: '$5000', perks: ['Logo on website'] },
  { category: 'Silver', price: '$2000', perks: ['Mention in newsletter'] },
]);

import SponsorsPage from '@/app/(frontend)/sponsors/page';

describe('Sponsors Page', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders packages supplied by the legacy content reader with Web-Redesign off', async () => {
    mockRedesign.mockResolvedValue(false);
    mockReadLegacySponsors.mockResolvedValue({ introduction: { heading: 'Edited introduction', description: 'Edited copy' }, sponsors: { contactHeading: 'Edited contact', contactDescription: 'Contact text', contactEmail: 'contact@example.org' }, sponsorshipPackages: [
      { name: 'Gold', price: 5000, benefits: [{ benefit: 'Logo on website' }] },
      { name: 'Silver', price: 2000, benefits: [] },
    ] });
    render(await SponsorsPage());
    const cards = screen.getAllByTestId('sponsor-card');
    expect(cards).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Gold' })).toBeInTheDocument();
    expect(screen.getByTestId('contact-us-card')).toHaveTextContent('Edited contact Contact text contact@example.org');
    expect(mockReadLegacySponsors).toHaveBeenCalled();
    expect(mockReadSponsors).not.toHaveBeenCalled();
  });

  it('renders the redesign and its destinations with Web-Redesign on', async () => {
    mockRedesign.mockResolvedValue(true);
    mockReadSponsors.mockResolvedValue(sponsorsPageSchema.parse({
      ...staticContent,
      partners: [{ partner: { name: 'Published sponsor', _status: 'published', website: 'https://example.org' } }],
    }));

    render(await SponsorsPage());

    expect(screen.getByRole('heading', { name: 'Become a Sponsor', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sponsor Us' })).toHaveAttribute('href', '#contact-us');
    expect(screen.getByRole('region', { name: 'Get in touch with us' })).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('link', { name: 'Explore our projects' })).toHaveAttribute('href', '/projects');
    expect(screen.getByRole('link', { name: 'Explore our events' })).toHaveAttribute('href', '/events');
    expect(screen.getByRole('link', { name: 'Send an email' })).toHaveAttribute('href', 'mailto:partnerships@utmist.skule.ca');
    expect(screen.getByRole('region', { name: 'Join our growing network of sponsors' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Published sponsor' })).toHaveAttribute('href', 'https://example.org/');
    expect(screen.queryByTestId('sponsor-card')).not.toBeInTheDocument();
  });

  it('omits the entire sponsor network when there are no published placements', async () => {
    mockRedesign.mockResolvedValue(true);
    mockReadSponsors.mockResolvedValue(sponsorsPageSchema.parse(staticContent));
    render(await SponsorsPage());

    expect(screen.queryByRole('region', { name: 'Join our growing network of sponsors' })).not.toBeInTheDocument();
    expect(screen.queryByText(staticContent.sponsors.networkDescription)).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Sponsors and partners' })).not.toBeInTheDocument();
  });

  it('limits the visible sponsors to the first selected placements', async () => {
    mockRedesign.mockResolvedValue(true);
    mockReadSponsors.mockResolvedValue(sponsorsPageSchema.parse({
      ...staticContent,
      partners: Array.from({ length: SPONSORS_DISPLAY_LIMIT + 2 }, (_, index) => ({
        partner: { name: `Sponsor ${index}`, _status: 'published', website: `https://example.org/${index}` },
      })),
    }));
    render(await SponsorsPage());
    expect(screen.getByRole('link', { name: 'Sponsor 0' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `Sponsor ${SPONSORS_DISPLAY_LIMIT - 1}` })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: `Sponsor ${SPONSORS_DISPLAY_LIMIT}` })).not.toBeInTheDocument();
  });

  it('hides the entire additional partnership panel when related links are empty', async () => {
    mockRedesign.mockResolvedValue(true);
    mockReadSponsors.mockResolvedValue(sponsorsPageSchema.parse({
      ...staticContent,
      sponsors: { ...staticContent.sponsors, relatedLinks: [], flexibleHeading: '', flexibleDescription: '', learnMoreHeading: '' },
    }));
    render(await SponsorsPage());
    expect(screen.queryByRole('region', { name: staticContent.sponsors.flexibleHeading })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: staticContent.sponsors.learnMoreHeading })).not.toBeInTheDocument();
    expect(document.querySelector('.sponsors-redesign-references')).toBeNull();
  });

  it('names partner links independently when they share one logo', async () => {
    mockRedesign.mockResolvedValue(true);
    mockReadSponsors.mockResolvedValue(sponsorsPageSchema.parse({
      ...staticContent,
      partners: ['Alpha', 'Beta'].map(name => ({ partner: {
        name, _status: 'published', website: `https://example.org/${name}`,
        logo: { _status: 'published', kind: 'image', source: '/shared.svg', altText: 'Shared logo' },
      } })),
    }));
    render(await SponsorsPage());
    expect(screen.getByRole('link', { name: 'Alpha' })).toHaveAttribute('href', 'https://example.org/Alpha');
    expect(screen.getByRole('link', { name: 'Beta' })).toHaveAttribute('href', 'https://example.org/Beta');
  });

  it('names unlinked partners independently when they share a logo', async () => {
    mockRedesign.mockResolvedValue(true);
    mockReadSponsors.mockResolvedValue(sponsorsPageSchema.parse({
      ...staticContent,
      partners: ['Alpha', 'Beta'].map(name => ({ partner: {
        name, _status: 'published', website: '',
        logo: { _status: 'published', kind: 'image', source: '/shared.svg', altText: 'Shared logo' },
      } })),
    }));
    render(await SponsorsPage());
    const roster = within(screen.getByRole('list', { name: 'Sponsors and partners' }));
    expect(roster.queryByRole('link')).not.toBeInTheDocument();
    expect(roster.getByRole('img', { name: 'Alpha' })).toBeInTheDocument();
    expect(roster.getByRole('img', { name: 'Beta' })).toBeInTheDocument();
  });

  it('shows the partner name and keeps its link when the image fails to load', async () => {
    mockRedesign.mockResolvedValue(true);
    mockReadSponsors.mockResolvedValue(sponsorsPageSchema.parse({
      ...staticContent,
      partners: [{ partner: {
        name: 'Alpha', _status: 'published', website: 'https://example.org/alpha',
        logo: { _status: 'published', kind: 'image', source: '/removed.svg', altText: 'Brand artwork' },
      } }],
    }));
    render(await SponsorsPage());
    const link = screen.getByRole('link', { name: 'Alpha' });
    fireEvent.error(within(link).getByRole('img'));
    expect(within(link).queryByRole('img')).not.toBeInTheDocument();
    expect(within(link).getByText('Alpha')).toBeVisible();
    expect(link).toHaveAttribute('href', 'https://example.org/alpha');
  });
});
