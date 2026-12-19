import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

let mockSignedIn = false;
let mockPathname = "/";
const mockCreateFlutedGlassRenderer = jest.fn();
jest.mock("@/shared/lib/client", () => ({
  useUser: () => ({ user: mockSignedIn ? { id: "test-user" } : null }),
  createFlutedGlassRenderer: (...args: unknown[]) => mockCreateFlutedGlassRenderer(...args),
}));
jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

import Navbar from "@/shared/ui/navbar";

beforeEach(() => {
  mockSignedIn = false;
  mockPathname = "/";
  mockCreateFlutedGlassRenderer.mockClear();
  mockCreateFlutedGlassRenderer.mockReturnValue({ setPaused: jest.fn(), dispose: jest.fn() });
});

it("uses the new navigation only when enabled", () => {
  const { rerender } = render(<Navbar />);
  expect(screen.queryByRole("navigation", { name: "Main navigation" })).not.toBeInTheDocument();
  rerender(<Navbar redesignEnabled />);
  expect(screen.getByRole("navigation", { name: "Main navigation" })).toBeInTheDocument();
});

it("uses the hero's viewport geometry for a standalone navbar", () => {
  const { rerender } = render(<Navbar redesignEnabled />);
  expect(mockCreateFlutedGlassRenderer).not.toHaveBeenCalled();

  mockPathname = "/applicants/positions";
  rerender(<Navbar redesignEnabled />);
  expect(mockCreateFlutedGlassRenderer).toHaveBeenCalledWith(
    expect.any(HTMLCanvasElement), expect.any(HTMLElement),
    expect.objectContaining({ geometryScale: "viewport" }),
  );
});

it("uses the same site links on Apply and Applicants without a MISTmatch caption", async () => {
  const user = userEvent.setup();
  mockPathname = "/apply";
  mockSignedIn = true;
  const { rerender } = render(<Navbar redesignEnabled />);
  const destinations = () => within(screen.getByRole("navigation", { name: "Main navigation" }))
    .getAllByRole("link").map((link) => link.getAttribute("href"));

  await user.click(screen.getByRole("button", { name: "Open menu" }));
  expect(screen.queryByText("MISTmatch")).not.toBeInTheDocument();
  const applyDestinations = destinations();
  expect(applyDestinations).toContain("/careers");
  expect(applyDestinations).toContain("/profile");

  for (const pathname of ["/applicants", "/applicants/positions"]) {
    mockPathname = pathname;
    rerender(<Navbar redesignEnabled />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));

    expect(screen.queryByText("MISTmatch")).not.toBeInTheDocument();
    expect(destinations()).toEqual(applyDestinations);
    expect(screen.queryByRole("link", { name: "Positions" })).not.toBeInTheDocument();
  }
});

it("links About to the homepage and updates the current destination as the pathname changes", () => {
  const { rerender } = render(<Navbar redesignEnabled />);
  const about = screen.getByRole("link", { name: "About", current: "page" });
  expect(about).toHaveAttribute("href", "/");

  for (const pathname of ["/projects", "/events", "/"]) {
    mockPathname = pathname;
    rerender(<Navbar redesignEnabled />);
    expect(screen.getByRole("link", { current: "page" })).toHaveAttribute("href", pathname);
  }
});

it("identifies the current page inside an expanded submenu", async () => {
  mockPathname = "/startups";
  const user = userEvent.setup();
  render(<Navbar redesignEnabled />);
  await user.hover(screen.getByRole("button", { name: "Programs" }));
  expect(screen.getByRole("link", { current: "page" })).toHaveAttribute("href", mockPathname);
});

it("opens and closes the mobile menu, restoring focus on Escape", async () => {
  const user = userEvent.setup();
  render(<Navbar redesignEnabled />);
  const toggle = screen.getByRole("button", { name: "Open menu" });
  await user.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  await user.click(screen.getByRole("link", { name: "Projects" }));
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  await user.click(toggle);
  screen.getByRole("link", { name: "Projects" }).focus();
  await user.keyboard("{Escape}");
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(toggle).toHaveFocus();
});

it("preserves programs and closes their disclosure with Escape", async () => {
  const user = userEvent.setup();
  render(<Navbar redesignEnabled />);
  await user.click(screen.getByRole("button", { name: "Open menu" }));
  const programs = screen.getByRole("button", { name: "Programs" });
  programs.focus();
  await user.keyboard("{Enter}");
  const program = screen.getByRole("link", { name: "MISTic R&D" });
  expect(program).toHaveAttribute("href", "/startups");
  expect(screen.queryByRole("link", { name: "EigenAI" })).not.toBeInTheDocument();
  program.focus();
  await user.keyboard("{Escape}");
  expect(programs).toHaveAttribute("aria-expanded", "false");
  expect(programs).toHaveFocus();
});

it("opens EigenAI on Events hover while keeping Events a direct page link", async () => {
  const user = userEvent.setup();
  render(<Navbar redesignEnabled />);
  await user.click(screen.getByRole("button", { name: "Open menu" }));
  const events = screen.getByRole("link", { name: "Events" });
  expect(events).toHaveAttribute("href", "/events");
  await user.hover(events);
  expect(screen.getByRole("link", { name: "EigenAI" })).toHaveAttribute("href", "/eigenai");
  await user.unhover(events);
  expect(screen.queryByRole("link", { name: "EigenAI" })).not.toBeInTheDocument();
  await user.click(events);
  expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
});

it("dismisses a hover-opened submenu with Escape without taking focus from the page", async () => {
  const user = userEvent.setup();
  render(<><Navbar redesignEnabled /><button>Read more</button></>);
  const outside = screen.getByRole("button", { name: "Read more" });
  await user.click(outside);
  const programs = screen.getByRole("button", { name: "Programs" });
  await user.hover(programs);
  expect(programs).toHaveAttribute("aria-expanded", "true");

  await user.keyboard("{Escape}");

  expect(programs).toHaveAttribute("aria-expanded", "false");
  expect(outside).toHaveFocus();
});

it("supports the Events submenu with keyboard controls and restores focus on Escape", async () => {
  const user = userEvent.setup();
  render(<Navbar redesignEnabled />);
  await user.click(screen.getByRole("button", { name: "Open menu" }));
  const toggle = screen.getByRole("link", { name: "Events" });
  toggle.focus();
  await user.keyboard("{ArrowDown}");
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  await user.tab();
  expect(screen.getByRole("link", { name: "EigenAI" })).toHaveFocus();
  await user.keyboard("{Escape}");
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(toggle).toHaveFocus();
});

it("keeps mobile submenu layout stable until the next navigation item is activated", async () => {
  const user = userEvent.setup();
  render(<Navbar redesignEnabled />);
  await user.click(screen.getByRole("button", { name: "Open menu" }));
  const events = screen.getByRole("link", { name: "Events" });
  events.focus();
  await user.keyboard("{ArrowDown}");
  const programs = screen.getByRole("button", { name: "Programs" });
  programs.focus();
  // Touch focus happens before click; collapsing here would move Programs.
  expect(events).toHaveAttribute("aria-expanded", "true");
  await user.keyboard("{Enter}");
  expect(events).toHaveAttribute("aria-expanded", "false");
  expect(programs).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("link", { name: "MISTic R&D" })).toBeVisible();
});

it("links signed-out visitors to login and members to their profile", () => {
  const { rerender } = render(<Navbar redesignEnabled />);
  fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
  expect(screen.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/auth");
  mockSignedIn = true;
  rerender(<Navbar redesignEnabled />);
  expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute("href", "/profile");
});

it("keeps the navbar mounted while closing disclosures on route changes and history navigation", () => {
  const { rerender } = render(<Navbar redesignEnabled />);
  const navigation = screen.getByRole("navigation", { name: "Main navigation" });
  const logo = screen.getByRole("link", { name: "UTMIST home" });
  const toggle = screen.getByRole("button", { name: "Open menu" });
  const programs = screen.getByRole("button", { name: "Programs" });

  for (const pathname of ["/ml-fundamentals", "/sponsors", "/", "/projects", "/", "/ml-fundamentals"]) {
    fireEvent.click(toggle);
    fireEvent.click(programs);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(programs).toHaveAttribute("aria-expanded", "true");
    mockPathname = pathname;
    rerender(<Navbar redesignEnabled />);
    expect(screen.getByRole("navigation", { name: "Main navigation" })).toBe(navigation);
    expect(screen.getByRole("link", { name: "UTMIST home" })).toBe(logo);
    expect(screen.getByRole("button", { name: "Open menu" })).toBe(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(programs).toHaveAttribute("aria-expanded", "false");
  }
});

it("keeps the same global navigation destinations on home and academics", () => {
  const { container, rerender } = render(<Navbar redesignEnabled />);
  const destinations = () => [...container.querySelectorAll("nav a")].map((link) => link.getAttribute("href"));
  const homeDestinations = destinations();
  mockPathname = "/ml-fundamentals";
  rerender(<Navbar redesignEnabled />);
  expect(destinations()).toEqual(homeDestinations);
});
