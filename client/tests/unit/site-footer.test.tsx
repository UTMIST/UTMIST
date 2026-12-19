import { render, screen, within } from "@testing-library/react";

jest.mock("@/shared/ui/fluted-glass-background", () => ({
  FlutedGlassBackground: () => null,
}));

import { SiteFooter } from "@/shared/ui/site-footer";

it.each([false, true])("renders the supplied social links with Web-Redesign set to %s", (redesignEnabled) => {
  const socialLinks = [
    { label: "Discord", url: "https://discord.com/invite/published" },
    { label: "Newsletter", url: "https://example.org/news" },
  ];
  render(<SiteFooter redesignEnabled={redesignEnabled} socialLinks={socialLinks} />);
  const list = screen.getByRole("list", { name: "UTMIST social media" });
  const links = within(list).getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual(socialLinks.map(({ url }) => url));
  expect(links[0]).toHaveAccessibleName("UTMIST on Discord");
  expect(links[1]).toHaveAccessibleName("UTMIST on Newsletter");
  expect(links[0]).toHaveAttribute("rel", "noopener noreferrer");
});

it("renders no social group when no links are supplied", () => {
  render(<SiteFooter socialLinks={[]} />);
  expect(screen.queryByRole("list", { name: "UTMIST social media" })).not.toBeInTheDocument();
});
