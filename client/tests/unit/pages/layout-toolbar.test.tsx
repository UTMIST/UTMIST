/** @jest-environment node */

import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const mockSiteFooter = jest.fn();
const mockHideOnEigenAI = jest.fn(({ children }: { children: ReactNode }) => children);
const mockRedesignEnabled = jest.fn();
const mockRecruitment = jest.fn();
const socialLinks = [{ label: "Discord", url: "https://discord.com/invite/published" }];
let mockPath = "/";
jest.mock("next/navigation", () => ({ usePathname: () => mockPath }));

jest.mock("@vercel/toolbar/next", () => ({
  VercelToolbar: () => <div data-testid="vercel-toolbar" />,
}));
jest.mock("next/script", () => ({ __esModule: true, default: () => null }));
jest.mock("@/shared/ui", () => ({ Footer: () => null }));
jest.mock("@/shared/ui/client", () => ({
  Navbar: () => null,
  WebRedesignProvider: ({ children }: { children: ReactNode }) => children,
  SiteFooter: (props: unknown) => { mockSiteFooter(props); return null; },
  ScrollToTop: () => <button>Scroll to top</button>,
  HideOnEigenAI: (props: { children: ReactNode }) => mockHideOnEigenAI(props),
}));
jest.mock("react-hot-toast", () => ({ Toaster: () => null }));

jest.mock("@/shared/lib/server", () => ({
  isWebRedesignEnabled: () => mockRedesignEnabled(),
  isRecruitmentPreviewEnabled: () => mockRecruitment(),
  readSiteSocialLinks: jest.fn(async () => socialLinks),
}));

import RootLayout from "@/app/(frontend)/layout";

const originalEnv = process.env;

describe("frontend toolbar visibility", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRedesignEnabled.mockResolvedValue(false);
    mockRecruitment.mockResolvedValue(false);
    mockPath = "/";
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it.each([
    { name: "local development", nodeEnv: "development", vercelEnv: undefined, visible: true },
    { name: "linked local development", nodeEnv: "development", vercelEnv: "development", visible: true },
    { name: "Preview with platform injection", nodeEnv: "production", vercelEnv: "preview", visible: false },
    { name: "Production", nodeEnv: "production", vercelEnv: "production", visible: false },
    { name: "a standalone production build", nodeEnv: "production", vercelEnv: undefined, visible: false },
    { name: "development with Production credentials", nodeEnv: "development", vercelEnv: "production", visible: false },
    { name: "tests", nodeEnv: "test", vercelEnv: undefined, visible: false },
  ] as const)("renders the expected toolbar in $name", async ({ nodeEnv, vercelEnv, visible }) => {
    process.env = { ...originalEnv, NODE_ENV: nodeEnv };
    if (vercelEnv) process.env.VERCEL_ENV = vercelEnv;
    else delete process.env.VERCEL_ENV;

    const markup = renderToStaticMarkup(
      await RootLayout({ children: <main>Page content</main> }),
    );

    expect(markup).toContain("Page content");
    expect(markup.includes('data-testid="vercel-toolbar"')).toBe(visible);
  });

  it("limits the MISTMatch shell to recruitment pages across navigations", async () => {
    mockRecruitment.mockResolvedValue(true);
    const layout = await RootLayout({ children: <main /> });
    for (const path of ["/careers", "/apply", "/apply/role", "/applicants/positions", "/projects"]) {
      mockPath = path;
      renderToStaticMarkup(layout);
      expect(mockSiteFooter).toHaveBeenLastCalledWith({ redesignEnabled: path !== "/projects", socialLinks });
    }
  });

  it.each([false, true])("selects the footer and scroll control with Web-Redesign set to %s", async (enabled) => {
    mockRedesignEnabled.mockResolvedValue(enabled);

    const markup = renderToStaticMarkup(
      await RootLayout({ children: <main>Page content</main> }),
    );

    expect(mockSiteFooter).toHaveBeenLastCalledWith({ redesignEnabled: enabled, socialLinks });
    expect(markup.includes("Scroll to top")).toBe(!enabled);
    expect(mockHideOnEigenAI).toHaveBeenCalledTimes(2);
  });
});
