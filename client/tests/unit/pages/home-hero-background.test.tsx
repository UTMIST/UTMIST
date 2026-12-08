import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import HomeHeroBackground from "@/features/public-site/components/home-hero-background";
import { Footer } from "@/shared/ui";

const mockSetPaused = jest.fn();
const mockSetFooterPaused = jest.fn();
const mockDispose = jest.fn();
jest.mock("@/shared/lib/client", () => ({
  createFlutedGlassRenderer: (_canvas: HTMLCanvasElement, surface: HTMLElement) => ({
    setPaused: surface.classList.contains("footer-backdrop") ? mockSetFooterPaused : mockSetPaused,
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
  render(<section><HomeHeroBackground /></section>);

  await user.tab();
  expect(screen.getByRole("button", { name: "Pause background animation" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("button", { name: "Resume background animation" })).toHaveFocus();
  expect(mockSetPaused).toHaveBeenLastCalledWith(true);
  await user.keyboard(" ");
  expect(screen.getByRole("button", { name: "Pause background animation" })).toHaveFocus();
  expect(mockSetPaused).toHaveBeenLastCalledWith(false);
});

it("releases the renderer when the homepage is unmounted", () => {
  const { unmount } = render(<section><HomeHeroBackground /></section>);
  unmount();
  expect(mockDispose).toHaveBeenCalledTimes(1);
});

it.each([false, true])("synchronizes both controls with reduced motion set to %s", async (reducedMotion) => {
  prefersReducedMotion = reducedMotion;
  const user = userEvent.setup();
  render(
    <>
      <section aria-label="Hero"><HomeHeroBackground /></section>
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
