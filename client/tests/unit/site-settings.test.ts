/** @jest-environment node */

import { readSiteSocialLinks } from "@/shared/lib/content/site-settings";
import { defaultSocialLinks } from "@/shared/lib/content/site-social-links";
import { evaluateFlag } from "@/shared/lib/flags/server";

const mockFindGlobal = jest.fn();
jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("next/server", () => ({ connection: jest.fn() }));
jest.mock("@/shared/lib/flags/server", () => ({ evaluateFlag: jest.fn() }));
jest.mock("payload", () => ({ getPayload: async () => ({ findGlobal: mockFindGlobal }) }));
jest.mock("../../payload.config", () => ({ __esModule: true, default: {} }));

const originalEnv = process.env;
beforeEach(() => {
  jest.resetAllMocks();
  process.env = { ...originalEnv, VERCEL_ENV: "preview" };
  jest.mocked(evaluateFlag).mockResolvedValue(true);
});
afterEach(() => {
  process.env = originalEnv;
});

it("reads published links in editor order and strips internal fields", async () => {
  const socialLinks = [
    { label: "Discord", url: "https://discord.com/invite/published" },
    { label: "GitHub", url: "https://github.com/UTMIST" },
  ];
  mockFindGlobal.mockResolvedValue({
    _status: "published",
    socialLinks: socialLinks.map((link) => ({ ...link, id: "internal" })),
  });
  await expect(readSiteSocialLinks()).resolves.toEqual(socialLinks);
  expect(mockFindGlobal).toHaveBeenCalledWith({
    slug: "site-settings", draft: false, overrideAccess: false, depth: 0,
    select: { _status: true, socialLinks: true },
  });
});

it("uses the bundled links without reading Payload when CMS access is off", async () => {
  jest.mocked(evaluateFlag).mockResolvedValue(false);
  await expect(readSiteSocialLinks()).resolves.toEqual(defaultSocialLinks);
  expect(mockFindGlobal).not.toHaveBeenCalled();
});

it("uses the bundled links in production", async () => {
  process.env.VERCEL_ENV = "production";
  await expect(readSiteSocialLinks()).resolves.toEqual(defaultSocialLinks);
  expect(evaluateFlag).not.toHaveBeenCalled();
  expect(mockFindGlobal).not.toHaveBeenCalled();
});

it("treats an empty published list as an editorial choice", async () => {
  mockFindGlobal.mockResolvedValue({ _status: "published", socialLinks: [] });
  await expect(readSiteSocialLinks()).resolves.toEqual([]);
});

describe("bundled fallback with CMS access enabled in Preview", () => {
  beforeEach(() => {
    jest.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("uses the bundled links when settings are unpublished", async () => {
    mockFindGlobal.mockResolvedValue({
      _status: "draft", socialLinks: [{ label: "Draft link", url: "https://example.com/draft" }],
    });
    await expect(readSiteSocialLinks()).resolves.toEqual(defaultSocialLinks);
  });

  it("uses the bundled links when a published link has an invalid destination", async () => {
    mockFindGlobal.mockResolvedValue({
      _status: "published", socialLinks: [{ label: "Bad destination", url: "javascript:alert(1)" }],
    });
    await expect(readSiteSocialLinks()).resolves.toEqual(defaultSocialLinks);
  });

  it("uses the bundled links when Payload is unavailable", async () => {
    mockFindGlobal.mockRejectedValue(new Error("Payload database unavailable"));
    await expect(readSiteSocialLinks()).resolves.toEqual(defaultSocialLinks);
  });
});
