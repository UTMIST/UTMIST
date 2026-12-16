import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server.node";
import ApplicantsLayout from "@/app/(frontend)/applicants/layout";
import PositionsPage from "@/features/recruitment/components/reviewer/PositionsPageClient";
import { getDefaultReviewerFixtureAdapter, recruitmentReviewers } from "@/features/recruitment/components/reviewer/reviewer-utils";

const engineering = recruitmentReviewers[0];
const scope = {
  reviewers: recruitmentReviewers,
  initialReviewerId: engineering.id,
  editableDepartmentIds: engineering.departmentIds,
};

const mockParams = jest.fn(() => new URLSearchParams());

jest.mock("next/navigation", () => ({
  useSearchParams: () => mockParams(),
  usePathname: () => "/applicants/positions",
}));

it("hydrates the permitted reviewer without restoring default rows or enabling edits", () => {
  const academics = recruitmentReviewers[1];
  const page = (
    <ApplicantsLayout>
      <PositionsPage reviewers={[academics]} initialReviewerId={academics.id} editableDepartmentIds={[]} />
    </ApplicantsLayout>
  );
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(page);
  const deadline = within(container).getByLabelText("Close date for Workshop Developer");
  expect(deadline).toBeDisabled();
  const onRecoverableError = jest.fn();
  render(page, { container, hydrate: true, onRecoverableError });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Reviewer scope")).toHaveValue(academics.id);
  expect(screen.queryByText("Platform Developer")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Close date for Workshop Developer")).toBe(deadline);

  const adapter = getDefaultReviewerFixtureAdapter();
  const before = adapter.listReviewerPostings(academics.id);
  fireEvent.change(deadline, { target: { value: "2027-02-01" } });
  expect(adapter.listReviewerPostings(academics.id)).toEqual(before);
});

it("filters scoped positions and opens the corresponding reviewer queue", () => {
  render(<ApplicantsLayout><PositionsPage {...scope} /></ApplicantsLayout>);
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
    .toHaveAttribute("href", "/applicants?reviewer=reviewer-engineering&posting=infrastructure-developer&demo=1");
  expect(screen.queryByRole("link", { name: "View applicants for Platform Developer" })).not.toBeInTheDocument();

  fireEvent.click(screen.getByRole("button", { name: "New position" }));
  expect(screen.getByRole("form", { name: "New position" })).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("Reviewer scope"), { target: { value: "reviewer-academics" } });
  expect(screen.getByRole("link", { name: "View applicants for Workshop Developer" })).toBeInTheDocument();
  expect(screen.queryByText("Infrastructure Developer")).not.toBeInTheDocument();
  expect(screen.queryByRole("form", { name: "New position" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "New position" })).toBeDisabled();
  expect(screen.getByRole("switch", { name: "Applications open for Workshop Developer" })).toBeDisabled();
  expect(screen.getByLabelText("Close date for Workshop Developer")).toBeDisabled();
});

it("creates a position, changes its deadline, and closes applications", async () => {
  render(<PositionsPage {...scope} />);
  fireEvent.click(screen.getByRole("button", { name: "New position" }));
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Docs Maintainer" } });
  fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Maintain the internal engineering docs." } });
  fireEvent.change(screen.getByLabelText("Close date", { exact: true }), { target: { value: "2027-01-07" } });
  fireEvent.click(screen.getByRole("button", { name: "Create position" }));

  expect(within(screen.getByRole("table", { name: "Open positions" })).getByText("Docs Maintainer")).toBeInTheDocument();
  const added = await getDefaultReviewerFixtureAdapter().createCandidateSession().listOpenPostings();
  const position = added.find(({ title }) => title === "Docs Maintainer");
  expect(position?.applicationUrl).toEqual(expect.stringMatching(/^https:\/\//));
  fireEvent.change(screen.getByLabelText("Close date for Docs Maintainer"), { target: { value: "2026-11-15" } });
  expect(within(screen.getByRole("table", { name: "Scheduled to close positions" })).getByText("Docs Maintainer")).toBeInTheDocument();
  const status = screen.getByRole("switch", { name: "Applications open for Docs Maintainer" });
  status.focus();
  fireEvent.click(status);
  expect(within(screen.getByRole("table", { name: "Closed positions" })).getByText("Docs Maintainer")).toBeInTheDocument();
  expect(screen.getByRole("switch", { name: "Applications open for Docs Maintainer", checked: false })).toHaveFocus();
  const remaining = await getDefaultReviewerFixtureAdapter().createCandidateSession().listOpenPostings();
  expect(remaining.some(({ title }) => title === "Docs Maintainer")).toBe(false);
});

it("keeps the workspace tabs in sample mode when the user opens the demo", () => {
  mockParams.mockReturnValueOnce(new URLSearchParams("demo=1"));
  render(<ApplicantsLayout><PositionsPage {...scope} /></ApplicantsLayout>);
  const nav = screen.getByRole("navigation", { name: "Reviewer workspace" });
  expect(within(nav).getByRole("link", { name: "Applications" })).toHaveAttribute("href", "/applicants?demo=1");
  expect(within(nav).getByRole("link", { name: "Positions" })).toHaveAttribute("href", "/applicants/positions?demo=1");
});
