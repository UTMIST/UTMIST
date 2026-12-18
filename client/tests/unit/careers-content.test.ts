/** @jest-environment node */
import {
  careersPageDefinition,
  careersPageFallback,
  careersPageSchema,
  partitionCareerListings,
  readCareersPage,
  readCareerListings,
} from "@/features/careers/lib/careers-page";

const mockClient = jest.fn();
const mockReadCmsContent = jest.fn();
jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("@/shared/lib/server", () => ({
  createClient: () => mockClient(),
  payloadCareersPageReader: { read: jest.fn() },
  readCmsContent: (...args: unknown[]) => mockReadCmsContent(...args),
}));

describe("Careers content", () => {
  it("preserves published FAQ entries in order without exposing extra fields", () => {
    const faq = [
      { question: "Question 1", answer: "Answer 1" },
      { question: "Question 2", answer: "Answer 2" },
    ];
    const page = careersPageSchema.parse({
      slug: "careers",
      template: "careers",
      introduction: { heading: "Careers", description: "Join UTMIST" },
      faq: faq.map((item, id) => ({ ...item, id })),
    });
    expect(page.faq).toEqual(faq);
  });

  it("uses the page relationship to distinguish open and closed positions", () => {
    const listing = (overrides: Record<string, unknown>) => ({
      id: "test",
      title: "Test role",
      department: "Test",
      applicationUrl: "https://apply.example.com/test",
      ...overrides,
    });

    const { careerListings } = careersPageSchema.parse({
      slug: "careers",
      template: "careers",
      introduction: { heading: "Careers", description: "Join UTMIST" },
      careerListings: [
      listing({ closesAt: "2026-12-09T00:00:00.000Z" }),
      listing({ opensAt: "2026-12-10T00:00:00.000Z" }),
      listing({ closesAt: "2026-12-08T00:00:00.000Z" }),
      ],
    });
    const { open, closed } = partitionCareerListings(
      careerListings,
      new Date("2026-12-09T12:00:00.000Z"),
    );

    expect(open).toHaveLength(1);
    expect(closed).toHaveLength(2);
  });

  it("rejects application destinations that are not HTTP(S)", () => {
    expect(() => careersPageSchema.parse({
      slug: "careers",
      template: "careers",
      introduction: { heading: "Careers", description: "Join UTMIST" },
      careerListings: [{
        id: "unsafe-link",
        title: "Test role",
        department: "Test",
        applicationUrl: "javascript:alert(1)",
      }],
    })).toThrow();
  });

  it("uses the shared CMS source policy with a static fallback", async () => {
    mockReadCmsContent.mockResolvedValue(careersPageFallback);

    await expect(readCareersPage()).resolves.toBe(careersPageFallback);
    expect(mockReadCmsContent).toHaveBeenCalledWith({
      definition: careersPageDefinition,
      fallback: careersPageFallback,
      reader: expect.objectContaining({ read: expect.any(Function) }),
    });
  });
});

it("uses the posting window view only in a database preview and never substitutes sample listings", async () => {
  const cms = [{ id: 1, title: "CMS role", department: "Labs", applicationUrl: "https://example.org" }];
  expect((await readCareerListings(cms, false))?.open).toEqual(cms);
  expect(mockClient).not.toHaveBeenCalled();
  const query = {
    from: jest.fn().mockReturnThis(), select: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(), returns: jest.fn(),
  };
  mockClient.mockResolvedValue(query);
  query.returns.mockResolvedValueOnce({ data: [{
    id: "new", title: "Database role", department: { name: "Academics" }, summary: "Details",
    applicationPath: "academics/database-role",
    closesAt: "2027-01-15T12:00:00Z",
  }] });
  expect(await readCareerListings(cms, true)).toEqual({ open: [{
    id: "academics/database-role", title: "Database role", description: "Details", department: "Academics",
    applicationUrl: "/apply/academics/database-role",
    closesAt: "2027-01-15T12:00:00Z",
  }], closed: [] });
  expect(query.from).toHaveBeenCalledWith("open_recruitment_postings_with_resume_requirement");
  query.returns.mockResolvedValueOnce({ data: [] });
  expect(await readCareerListings(cms, true)).toEqual({ open: [], closed: [] });
  query.returns.mockResolvedValueOnce({ error: { code: "unavailable" } });
  expect(await readCareerListings(cms, true)).toBeNull();
});
