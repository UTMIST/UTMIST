/** @jest-environment node */
import type { AccessArgs } from "payload";
import { MISTY_CMS_STRATEGY } from "@/cms/access";
import { Pages } from "@/cms/collections/Pages";
import { academicsContentSchema, academicsImageSchema, academicsLinkSchema } from "@/shared/lib";
import { academicsContent, academicsDefinition } from "@/features/public-site/data/academics";
import { readAcademics } from "@/features/public-site/lib/academics";
import { payloadAcademicsReader } from "@/shared/lib/content/payload-academics";

const pageWith = (academics: unknown) => ({ docs: [{ academics }] });
const mockFind = jest.fn();
const mockGetPayload = jest.fn(async () => ({ find: mockFind }));
const mockEvaluate = jest.fn();
const mockConnection = jest.fn();
jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("payload", () => ({ getPayload: () => mockGetPayload() }));
jest.mock("../../payload.config", () => ({ __esModule: true, default: {} }));
jest.mock("next/server", () => ({ connection: () => mockConnection() }));
jest.mock("@/shared/lib/server", () => ({
  readCmsContent: jest.requireActual("@/shared/lib/content/cms").readCmsContent,
  payloadAcademicsReader: jest.requireActual("@/shared/lib/content/payload-academics").payloadAcademicsReader,
}));
jest.mock("@/shared/lib/flags/server", () => ({
  evaluateFlag: (...args: unknown[]) => mockEvaluate(...args),
}));

const originalEnv = process.env;
beforeEach(() => {
  process.env = { ...originalEnv, NODE_ENV: "development" };
  delete process.env.VERCEL;
  delete process.env.VERCEL_ENV;
  jest.clearAllMocks();
  mockEvaluate.mockResolvedValue(true);
  mockFind.mockReset().mockResolvedValue(pageWith(academicsContent));
});
afterEach(() => { process.env = originalEnv; });

describe("Academics editorial permissions", () => {
  it.each([
    [null, false],
    [{ collection: "members" }, false],
    [{ role: "admin" }, false],
    [{ collection: "cms-users" }, false],
    [{ collection: "cms-users", _strategy: MISTY_CMS_STRATEGY, cmsRoles: ["partners"] }, false],
    [{ collection: "cms-users", _strategy: MISTY_CMS_STRATEGY, cmsRoles: ["website-pages"] }, true],
  ])("checks editor identity for %j", async (user, allowed) => {
    const args = { req: { user } } as AccessArgs;
    for (const operation of ["create", "update", "delete", "readVersions"] as const) {
      expect(await Pages.access?.[operation]?.(args)).toBe(allowed);
    }
    expect(await Pages.access?.read?.(args)).toEqual(allowed ? true : { _status: { equals: "published" } });
  });
});

describe("Academics content validation", () => {
  it("normalizes cleared optional fields and strips CMS metadata", () => {
    const result = academicsContentSchema.parse({
      ...academicsContent, _status: "published", updatedAt: "private",
      kickoff: { ...academicsContent.kickoff, resources: { slides: "", code: null } },
      teamNotice: " ", team: [{ ...academicsContent.team[0], image: null, isDirector: null }],
    });
    expect(result).not.toHaveProperty("_status");
    expect(result.kickoff.resources.slides).toBeUndefined();
    expect(result.kickoff.resources.code).toBeUndefined();
    expect(result.teamNotice).toBeUndefined();
    expect(result.team[0].image).toBeUndefined();
    expect(result.team[0].isDirector).toBe(false);
  });

  it.each(["javascript:alert(1)", "data:text/html,hello", "//example.org", "/\\example.org", "https://user:pass@example.org"])("rejects unsafe link %s", (url) => {
    expect(academicsLinkSchema.safeParse(url).success).toBe(false);
    expect(academicsContentSchema.safeParse({ ...academicsContent, kickoff: { ...academicsContent.kickoff, resources: { code: url } } }).success).toBe(false);
  });

  it.each(["/ml-fundamentals/2025", "https://example.org/slides.pdf"])("accepts supported link %s", (url) => {
    expect(academicsLinkSchema.safeParse(url).success).toBe(true);
  });

  it.each([
    ["/academics-redesign/workshop.png", true],
    ["https://project.supabase.co/storage/v1/object/public/photos/person.png", true],
    ["https://example.org/person.png", false],
    ["https://project.supabase.co/storage/v1/object/sign/photos/person.png", false],
    ["//example.org/person.png", false],
  ])("restricts images to the existing public asset policy (%s)", (url, valid) => {
    expect(academicsImageSchema.safeParse(url).success).toBe(valid);
  });

  it("rejects unlabeled FAQ links and empty published content", () => {
    expect(academicsContentSchema.safeParse({ ...academicsContent, faqs: [{ ...academicsContent.faqs[0], href: "/archive" }] }).success).toBe(false);
    expect(academicsContentSchema.safeParse({ ...academicsContent, topics: [] }).success).toBe(false);
    expect(academicsContentSchema.safeParse({ ...academicsContent, hero: { ...academicsContent.hero, title: " " } }).success).toBe(false);
  });
});

describe("Academics public source", () => {
  it.each([
    { name: "standalone production", env: { NODE_ENV: "production" } },
    { name: "tests", env: { NODE_ENV: "test" } },
    { name: "Vercel Production", env: { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production" } },
    { name: "Vercel Development", env: { NODE_ENV: "development", VERCEL: "1", VERCEL_ENV: "development" } },
  ] as const)("keeps bundled content and avoids Payload in $name", async ({ env }) => {
    process.env = { ...process.env, ...env };
    expect(await readAcademics()).toBe(academicsContent);
    expect(mockGetPayload).not.toHaveBeenCalled();
    expect(mockEvaluate).not.toHaveBeenCalled();
  });

  it("uses bundled Preview content when CMS access is Off", async () => {
    process.env = { ...process.env, NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview" };
    mockEvaluate.mockResolvedValue(false);
    expect(await readAcademics()).toBe(academicsContent);
    expect(mockGetPayload).not.toHaveBeenCalled();
  });

  it.each([
    { name: "local development", env: { NODE_ENV: "development" } },
    { name: "Vercel Preview", env: { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview" } },
  ] as const)("reads only published content and picks up edits in $name", async ({ env }) => {
    process.env = { ...process.env, ...env };
    const edited = { ...academicsContent, hero: { ...academicsContent.hero, title: "Edited title" }, topics: [...academicsContent.topics].reverse() };
    mockFind.mockResolvedValueOnce(pageWith(academicsContent)).mockResolvedValueOnce(pageWith(edited));
    expect(await readAcademics()).toEqual(academicsContent);
    expect(await readAcademics()).toEqual(edited);
    expect(mockFind).toHaveBeenCalledTimes(2);
    expect(mockConnection).toHaveBeenCalledTimes(2);
    expect(mockEvaluate).toHaveBeenCalledWith("CMS-Access");
    expect(mockFind).toHaveBeenCalledWith({
      collection: "pages", draft: false, overrideAccess: false, depth: 0, limit: 1, pagination: false,
      where: { and: [{ slug: { equals: "ml-fundamentals" } }, { _status: { equals: "published" } }] },
    });
    expect(mockFind.mock.calls[0][0]).not.toHaveProperty("user");
    expect(mockFind.mock.calls[0][0]).not.toHaveProperty("req");
  });

  it("keeps the page available if the record is missing or invalid", async () => {
    mockFind.mockResolvedValueOnce({ docs: [] }).mockResolvedValueOnce(pageWith({ hero: {} }));
    await expect(readAcademics()).resolves.toBe(academicsContent);
    await expect(readAcademics()).resolves.toBe(academicsContent);
  });

  it("hides database failures and rejects invalid keys before connecting", async () => {
    expect(await payloadAcademicsReader.read({ ...academicsDefinition, key: "../unsafe" })).toEqual({ status: "error", reason: "invalid-key" });
    expect(mockGetPayload).not.toHaveBeenCalled();
    mockFind.mockRejectedValueOnce(new Error("postgresql://private-credentials"));
    await expect(readAcademics()).resolves.toBe(academicsContent);
  });
});
