import { fireEvent, render, screen, within } from "@testing-library/react";
import ApplicantsLayout from "@/app/(frontend)/applicants/layout";
import PositionsPage from "@/features/recruitment/components/reviewer/PositionsPageClient";
import { getDefaultReviewerFixtureAdapter } from "@/features/recruitment/components/reviewer/reviewer-utils";

jest.mock("next/navigation", () => ({
  usePathname: () => "/applicants/positions",
}));

it("filters scoped positions and opens the corresponding reviewer queue", () => {
  render(<ApplicantsLayout><PositionsPage /></ApplicantsLayout>);
  const nav = screen.getByRole("navigation", { name: "Reviewer workspace" });
  expect(within(nav).getByRole("link", { name: "Applications" })).toHaveAttribute("href", "/applicants");
  expect(within(nav).getByRole("link", { name: "Positions" })).toHaveAttribute("aria-current", "page");
  const filters = screen.getByRole("form", { name: "Filter by" });
  fireEvent.click(within(filters).getByLabelText("Scheduled to close"));
  fireEvent.click(within(filters).getByRole("button", { name: "Apply filters" }));

  const summary = screen.getByRole("region", { name: "Position summary" });
  expect(within(summary).getByText("Scheduled to close").parentElement?.parentElement)
    .toHaveTextContent(/Scheduled to close\s*1/);
  expect(screen.getByRole("link", { name: "View applicants for Infrastructure Developer" }))
    .toHaveAttribute("href", "/applicants?reviewer=reviewer-engineering&posting=infrastructure-developer");
  expect(screen.queryByRole("link", { name: "View applicants for Platform Developer" })).not.toBeInTheDocument();

  fireEvent.change(screen.getByLabelText("Reviewer scope"), { target: { value: "reviewer-academics" } });
  expect(screen.getByRole("link", { name: "View applicants for Workshop Developer" })).toBeInTheDocument();
  expect(screen.queryByText("Infrastructure Developer")).not.toBeInTheDocument();
});

it("creates a position, changes its deadline, and closes applications", async () => {
  render(<PositionsPage />);
  fireEvent.click(screen.getByRole("button", { name: "New position" }));
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Docs Maintainer" } });
  fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Maintain the internal engineering docs." } });
  fireEvent.change(screen.getByLabelText("Close date", { exact: true }), { target: { value: "2027-01-07" } });
  fireEvent.click(screen.getByRole("button", { name: "Create position" }));

  expect(within(screen.getByRole("table", { name: "Open positions" })).getByText("Docs Maintainer")).toBeInTheDocument();
  const added = await getDefaultReviewerFixtureAdapter().createCandidateSession().listOpenPostings();
  expect(added.some(({ title }) => title === "Docs Maintainer")).toBe(true);
  fireEvent.change(screen.getByLabelText("Close date for Docs Maintainer"), { target: { value: "2026-11-15" } });
  expect(within(screen.getByRole("table", { name: "Scheduled to close positions" })).getByText("Docs Maintainer")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("switch", { name: "Applications open for Docs Maintainer" }));
  expect(within(screen.getByRole("table", { name: "Closed positions" })).getByText("Docs Maintainer")).toBeInTheDocument();
  const remaining = await getDefaultReviewerFixtureAdapter().createCandidateSession().listOpenPostings();
  expect(remaining.some(({ title }) => title === "Docs Maintainer")).toBe(false);
});
