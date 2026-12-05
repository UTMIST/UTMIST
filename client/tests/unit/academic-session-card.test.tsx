import { render, screen } from "@testing-library/react";
import { AcademicSessionCard } from "@/features/public-site/components/academic-session-card";
import type { AcademicSession } from "@/features/public-site/data/academics";

const session: AcademicSession = {
  id: "synthetic-session", title: "Synthetic session", track: "Foundations",
  description: "Synthetic description", date: "Unscheduled", time: "TBA", location: "TBA", resources: {},
};

it("hides the resources row when no links are published", () => {
  render(<AcademicSessionCard session={session} />);
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.queryByRole("list", { name: "Synthetic session resources" })).not.toBeInTheDocument();
});

it("formats workshop dates and times in Toronto", () => {
  render(<AcademicSessionCard session={{ ...session, startAt: "2026-10-13T22:30:00.000Z", endAt: "2026-10-14T00:00:00.000Z" }} />);
  expect(screen.getByText("October 13, 2026")).toBeInTheDocument();
  expect(screen.getByText("6:30 PM – 8:00 PM")).toBeInTheDocument();
});

it("uses the published destination independently for each available resource", () => {
  const resources = { slides: "https://example.org/slides.pdf", recording: "https://example.org/recording", code: "https://example.org/code" };
  const { rerender } = render(<AcademicSessionCard session={{ ...session, resources }} />);
  expect(screen.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(Object.values(resources));
  screen.getAllByRole("link").forEach((link) => expect(link).toHaveAttribute("rel", "noopener noreferrer"));
  rerender(<AcademicSessionCard session={{ ...session, resources: { code: resources.code } }} />);
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.queryByText(/Slides|Recording/)).not.toBeInTheDocument();
});
