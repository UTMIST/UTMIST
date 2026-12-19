import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { FlutedGlassBackground, Footer, HeroSection, PublicSiteHero } from "@/shared/ui";
import { WebRedesignProvider } from "@/shared/ui/client";

const mockSetPaused = jest.fn();
const mockSetFooterPaused = jest.fn();
const mockSetNavbarPaused = jest.fn();
const mockDispose = jest.fn();
jest.mock("@/shared/lib/client", () => ({
  createFlutedGlassRenderer: (_canvas: HTMLCanvasElement, surface: HTMLElement) => ({
    setPaused: surface.classList.contains("navbar-glass-backdrop")
      ? mockSetNavbarPaused
      : surface.classList.contains("footer-backdrop") ? mockSetFooterPaused : mockSetPaused,
    dispose: mockDispose,
  }),
}));

let prefersReducedMotion = false;
beforeEach(() => {
  jest.clearAllMocks();
  prefersReducedMotion = false;
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" && prefersReducedMotion,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    }),
  });
});

it("lets a visitor pause and resume the decorative background with the keyboard", async () => {
  const user = userEvent.setup();
  render(<PublicSiteHero title="Hero" headingId="hero-title" />);

  await user.tab();
  expect(screen.getByRole("button", { name: "Pause background animation" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("button", { name: "Resume background animation" })).toHaveFocus();
  expect(mockSetPaused).toHaveBeenLastCalledWith(true);
  await user.keyboard(" ");
  expect(screen.getByRole("button", { name: "Pause background animation" })).toHaveFocus();
  expect(mockSetPaused).toHaveBeenLastCalledWith(false);
});

it("releases the renderer when the hero is unmounted", () => {
  const { unmount } = render(<PublicSiteHero title="Hero" headingId="hero-title" />);
  unmount();
  expect(mockDispose).toHaveBeenCalledTimes(1);
});

it("keeps the navbar paused under reduced motion even when the hero resumes", async () => {
  prefersReducedMotion = true;
  const user = userEvent.setup();
  render(
    <>
      <PublicSiteHero title="Hero" headingId="hero-title" />
      <FlutedGlassBackground className="navbar-glass-backdrop" alwaysRespectReducedMotion />
    </>,
  );
  expect(mockSetNavbarPaused).toHaveBeenLastCalledWith(true);

  await user.click(screen.getByRole("button", { name: "Resume background animation" }));
  expect(mockSetPaused).toHaveBeenLastCalledWith(false);
  expect(mockSetNavbarPaused).toHaveBeenLastCalledWith(true);

  await user.click(screen.getByRole("button", { name: "Pause background animation" }));
});

it.each([false, true])("synchronizes both controls with reduced motion set to %s", async (reducedMotion) => {
  prefersReducedMotion = reducedMotion;
  const user = userEvent.setup();
  render(
    <>
      <PublicSiteHero variant="immersive" title="Hero" headingId="hero-title" />
      <Footer variant="redesign" />
    </>,
  );
  const hero = within(screen.getByRole("region", { name: "Hero" }));
  const footer = within(screen.getByRole("contentinfo"));
  const pause = "Pause background animation";
  const resume = "Resume background animation";
  const initialAction = reducedMotion ? resume : pause;
  const nextAction = reducedMotion ? pause : resume;

  expect(hero.getByRole("button", { name: initialAction })).toBeInTheDocument();
  expect(mockSetPaused).toHaveBeenLastCalledWith(reducedMotion);
  expect(mockSetFooterPaused).toHaveBeenLastCalledWith(reducedMotion);

  await user.click(footer.getByRole("button", { name: initialAction }));
  expect(hero.getByRole("button", { name: nextAction })).toBeInTheDocument();
  expect(footer.getByRole("button", { name: nextAction })).toHaveFocus();
  expect(mockSetPaused).toHaveBeenLastCalledWith(!reducedMotion);
  expect(mockSetFooterPaused).toHaveBeenLastCalledWith(!reducedMotion);

  await user.click(hero.getByRole("button", { name: nextAction }));
  expect(hero.getByRole("button", { name: initialAction })).toHaveFocus();
  expect(footer.getByRole("button", { name: initialAction })).toBeInTheDocument();
  expect(mockSetPaused).toHaveBeenLastCalledWith(reducedMotion);
  expect(mockSetFooterPaused).toHaveBeenLastCalledWith(reducedMotion);
});

it("only starts a hero renderer for the redesigned version of an existing page", () => {
  const page = (enabled: boolean) => (
    <WebRedesignProvider enabled={enabled}>
      <HeroSection title="Programs" subtitle="Find a program" />
    </WebRedesignProvider>
  );
  const { rerender } = render(page(false));
  expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  expect(mockSetPaused).not.toHaveBeenCalled();

  rerender(page(true));
  const hero = within(screen.getByRole("region", { name: "Programs" }));
  expect(hero.getByRole("button", { name: "Pause background animation" })).toBeInTheDocument();
  expect(mockSetPaused).toHaveBeenCalled();

  rerender(page(false));
  expect(mockDispose).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
