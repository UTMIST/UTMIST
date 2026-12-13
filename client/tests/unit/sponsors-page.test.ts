/** @jest-environment node */
import { readLegacySponsorsPage, readSponsorsPage } from "@/features/public-site/lib/sponsors-page";
import staticContent from "@/features/public-site/data/sponsors-redesign.json";
import { staticHomeSponsorItems } from "@/features/public-site/data/home-page";
import { SPONSORS_DISPLAY_LIMIT } from "@/shared/lib";

const mockFind = jest.fn();
const mockEvaluate = jest.fn();

jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("next/server", () => ({ connection: jest.fn() }));
jest.mock("payload", () => ({ getPayload: async () => ({ find: mockFind }) }));
jest.mock("../../payload.config", () => ({ __esModule: true, default: {} }));
jest.mock("@/shared/lib/flags/server", () => ({ evaluateFlag: (...args: unknown[]) => mockEvaluate(...args) }));
jest.mock("@/shared/lib/server", () => ({
  ...jest.requireActual("@/shared/lib/content/cms"),
  ...jest.requireActual("@/shared/lib/content/payload"),
}));

const originalEnv = process.env;
beforeEach(() => {
  jest.resetAllMocks();
  process.env = { ...originalEnv, NODE_ENV: "production", VERCEL_ENV: "preview" };
  mockEvaluate.mockResolvedValue(true);
});
afterEach(() => { process.env = originalEnv; });

it("uses static redesign content without opening Payload when CMS-Access is off", async () => {
  mockEvaluate.mockResolvedValue(false);

  const content = await readSponsorsPage();
  expect(content.sponsors).toMatchObject(staticContent.sponsors);
  expect(content.partners.map(partner => partner.name)).toEqual(
    staticHomeSponsorItems.slice(0, SPONSORS_DISPLAY_LIMIT).map(item => item.alt.replace(/ Logo$/, "")),
  );
  expect(content.partners).toContainEqual(expect.objectContaining({ name: "AMD", href: "https://www.amd.com/en", logo: { asset: "amd", altText: "AMD Logo" } }));
  expect(mockEvaluate).toHaveBeenCalledWith("CMS-Access");
  expect(mockFind).not.toHaveBeenCalled();
});

it("uses static legacy packages when CMS-Access is off", async () => {
  mockEvaluate.mockResolvedValue(false);
  const content = await readLegacySponsorsPage();
  expect(content.sponsorshipPackages[0]).toMatchObject({ name: "Bronze", price: 5000 });
  expect(content.sponsors.contactEmail).toBe("utorontomist@gmail.com");
  expect(mockFind).not.toHaveBeenCalled();
});

it("uses published legacy introduction and packages from Payload", async () => {
  mockFind.mockResolvedValue({ docs: [{
    introduction: { heading: "Updated introduction", description: "Updated description" },
    sponsors: { contactHeading: "Contact heading", contactDescription: "Contact description", contactEmail: "edit@example.org" },
    sponsorshipPackages: [{ name: "Custom", price: 1234, benefits: [{ benefit: "Updated benefit" }] }],
  }] });
  await expect(readLegacySponsorsPage()).resolves.toMatchObject({
    introduction: { heading: "Updated introduction" },
    sponsors: { contactHeading: "Contact heading", contactDescription: "Contact description", contactEmail: "edit@example.org" },
    sponsorshipPackages: [{ name: "Custom", price: 1234, benefits: [{ benefit: "Updated benefit" }] }],
  });
  expect(mockFind).toHaveBeenCalledWith(expect.objectContaining({ draft: false, overrideAccess: false }));
});

it("reports missing legacy CMS content rather than silently using static packages", async () => {
  mockFind.mockResolvedValue({ docs: [] });
  await expect(readLegacySponsorsPage()).rejects.toThrow("CMS content");
});

it("reads the published page with placement and logo relationships in page order", async () => {
  const sharedLogo = { _status: "published", kind: "image", source: "/shared.svg", altText: "Shared logo" };
  const placement = (name: string, logo: unknown, status = "published") => ({
    partner: { name, website: "https://example.org/" + name.toLowerCase(), _status: status, logo },
  });
  mockFind.mockResolvedValue({ docs: [{
    ...staticContent,
    sponsors: { ...staticContent.sponsors, heroHeading: "Edited Sponsors headline" },
    partners: [
      placement("Alpha", sharedLogo),
      placement("Beta", sharedLogo),
      placement("Missing", null),
      placement("Unpublished", { ...sharedLogo, _status: "draft" }),
      placement("Private", sharedLogo, "draft"),
      { partner: 42 },
    ],
  }] });

  const content = await readSponsorsPage();

  expect(content.sponsors.heroHeading).toBe("Edited Sponsors headline");
  expect(content.partners).toEqual([
    { name: "Alpha", href: "https://example.org/alpha", logo: { src: "/shared.svg", altText: "Shared logo" } },
    { name: "Beta", href: "https://example.org/beta", logo: { src: "/shared.svg", altText: "Shared logo" } },
    { name: "Missing", href: "https://example.org/missing" },
    { name: "Unpublished", href: "https://example.org/unpublished" },
  ]);
  expect(mockFind).toHaveBeenCalledTimes(1);
  expect(mockFind).toHaveBeenCalledWith({
    collection: "pages",
    where: { and: [
      { slug: { equals: "sponsors" } },
      { template: { equals: "sponsors" } },
      { _status: { equals: "published" } },
    ] },
    draft: false, overrideAccess: false, depth: 2, limit: 1, pagination: false,
  });
});

it.each([
  { outcome: "missing", docs: [] },
  { outcome: "invalid", docs: [{ ...staticContent, sponsors: { ...staticContent.sponsors, contactEmail: "" } }] },
])("reports $outcome CMS content with no static substitution", async ({ docs }) => {
  mockFind.mockResolvedValue({ docs });
  await expect(readSponsorsPage()).rejects.toThrow("CMS content");
});
