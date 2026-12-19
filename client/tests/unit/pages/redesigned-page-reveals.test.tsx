import { render, screen } from "@testing-library/react";
import { mockIsIntersecting } from "react-intersection-observer/test-utils";

import CareersPage from "@/features/careers/pages/careers";
import { academicsContent } from "@/features/public-site/data/academics";
import AcademicsRedesign from "@/features/public-site/pages/academics-redesign";

jest.mock("next/image", () => ({ __esModule: true, default: () => null }));
jest.mock("@/shared/lib/server", () => ({
  isRecruitmentPreviewEnabled: async () => false,
  isWebRedesignEnabled: async () => true,
  readSiteSocialLinks: async () => [],
}));
jest.mock("@/shared/ui/fluted-glass-background", () => ({
  FlutedGlassBackground: () => null,
}));
jest.mock("@/features/careers/lib/careers-page", () => ({
  readCareersPage: async () => ({
    introduction: { heading: "Careers", description: "Join UTMIST" },
    careerListings: [],
  }),
  readCareerListings: async () => ({ open: [], closed: [] }),
}));

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: () => ({ matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() }),
  });
  jest.spyOn(HTMLElement.prototype, "getBoundingClientRect")
    .mockReturnValue(new DOMRect(0, window.innerHeight + 100, 300, 100));
});

afterEach(() => jest.restoreAllMocks());

it.each([
  { page: "Academics", renderPage: async () => <AcademicsRedesign content={academicsContent} /> },
  { page: "Careers", renderPage: CareersPage },
])("reveals individual cards on $page as they reach the viewport", async ({ renderPage }) => {
  render(await renderPage());
  const [first, second] = screen.getAllByRole("article");

  expect(first).toHaveAttribute("data-home-reveal-state", "waiting");
  expect(second).toHaveAttribute("data-home-reveal-state", "waiting");

  mockIsIntersecting(first, true);
  expect(first).toHaveAttribute("data-home-reveal-state", "entering");
  expect(second).toHaveAttribute("data-home-reveal-state", "waiting");

  mockIsIntersecting(second, true);
  expect(second).toHaveAttribute("data-home-reveal-state", "entering");
});
