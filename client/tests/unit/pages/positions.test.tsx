import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server.node";
import ApplicantsLayout from "@/app/(frontend)/applicants/layout";
import { PositionsWorkspace, type PositionRow } from "@/features/recruitment/components/reviewer/PositionsPageClient";
import { ReviewerPagination } from "@/features/recruitment/components/reviewer/ReviewerPagination";
import { getDefaultReviewerFixtureAdapter, recruitmentReviewers } from "@/features/recruitment/components/reviewer/reviewer-utils";
import { candidatePreviewSeed } from "@/features/recruitment/components/candidate/video-editor-fixture";
import { PostingStatus, recruitmentId } from "@/features/recruitment/types";

jest.mock("next/navigation", () => ({
  usePathname: () => "/applicants/positions",
}));

const adapter = getDefaultReviewerFixtureAdapter();
const [engineering, academics] = recruitmentReviewers;

function workspace(reviewer = engineering, editable = true, rows?: PositionRow[]) {
  const departments = candidatePreviewSeed.departments.filter(({ id }) => reviewer.departmentIds.includes(id));
  return (
    <ApplicantsLayout>
      <PositionsWorkspace
        now={Date.parse("2026-11-01T15:00:00.000Z")}
        departments={departments}
        positions={rows ?? adapter.listReviewerPostings(reviewer.id).map(({ posting, applicantCount }) => ({
          applicantCount, posting: { ...posting, applicationPath: `engineering/${posting.id}` },
        }))}
        editableDepartmentIds={editable ? reviewer.departmentIds : []}
        onCreate={jest.fn()}
        onChange={jest.fn()}
      />
    </ApplicantsLayout>
  );
}

it("hydrates permitted rows without adding a sample reviewer or enabling edits", () => {
  const page = workspace(academics, false);
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(page);
  const deadline = within(container).getByLabelText("Close date for Workshop Developer");
  expect(deadline).toBeDisabled();
  const onRecoverableError = jest.fn();
  render(page, { container, hydrate: true, onRecoverableError });
  expect(onRecoverableError).not.toHaveBeenCalled();
  expect(screen.queryByLabelText("Reviewer scope")).not.toBeInTheDocument();
  expect(screen.queryByText("Platform Developer")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Close date for Workshop Developer")).toBe(deadline);
  expect(screen.getByRole("button", { name: "New position" })).toBeDisabled();
  expect(screen.getByRole("combobox", { name: "Status for Workshop Developer" })).toBeDisabled();
});

it("shows 25 positions per page and keeps the full tab count", () => {
  const [{ posting }] = adapter.listReviewerPostings(engineering.id);
  const rows = Array.from({ length: 26 }, (_, index) => ({
    posting: { ...posting, id: recruitmentId("posting", `open-${index}`), title: `Open role ${index + 1}` },
    applicantCount: 1,
  }));
  render(workspace(engineering, true, rows));

  const table = within(screen.getByRole("table", { name: "Open positions" }));
  expect(table.getAllByRole("row")).toHaveLength(26); // Header and 25 positions.

  fireEvent.click(screen.getByRole("button", { name: "Page 2" }));

  expect(table.getAllByRole("row")).toHaveLength(2);
  expect(table.getByText("Open role 26")).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: /Open\s*26/ })).toBeInTheDocument();
});

it("resets to page one when sorting, filtering, or switching position tabs", () => {
  const [{ posting }] = adapter.listReviewerPostings(engineering.id);
  const rows = Array.from({ length: 52 }, (_, index) => {
    const closed = index >= 26;
    const roleNumber = (index % 26) + 1;
    return {
      posting: {
        ...posting,
        id: recruitmentId("posting", `page-reset-${index}`),
        title: `${closed ? "Closed" : "Open"} role ${roleNumber}`,
        closesAt: new Date(Date.parse("2026-12-01T23:59:59.999Z") + roleNumber * 86_400_000).toISOString(),
        status: closed ? PostingStatus.Closed : PostingStatus.Open,
      },
      applicantCount: 1,
    };
  });
  render(workspace(engineering, true, rows));

  const pager = () => within(screen.getByRole("navigation", { name: "Position pages" }));
  const expectPageOne = () => {
    expect(pager().getByRole("button", { name: "Page 1", current: "page" })).toBeInTheDocument();
    expect(pager().getByRole("button", { name: "Page 2", current: false })).toBeInTheDocument();
  };

  fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Sort by close date" }), { target: { value: "latest" } });
  expectPageOne();

  fireEvent.click(pager().getByRole("button", { name: "Page 2" }));
  const filters = within(screen.getByRole("form", { name: "Filter By" }));
  fireEvent.click(filters.getByLabelText("Has applicants"));
  fireEvent.click(filters.getByRole("button", { name: "Apply filters" }));
  expectPageOne();

  fireEvent.click(pager().getByRole("button", { name: "Page 2" }));
  fireEvent.click(screen.getByRole("tab", { name: /Closed/ }));
  expectPageOne();
});

it("keeps nearby pages and both ends available in long page lists", () => {
  const onPageChange = jest.fn();
  render(<ReviewerPagination label="Position pages" page={8} pages={15} onPageChange={onPageChange} />);

  const pager = within(screen.getByRole("navigation", { name: "Position pages" }));
  expect(pager.getAllByRole("button").map((button) => button.textContent)).toEqual(["1", "7", "8", "9", "15"]);
  expect(pager.getAllByText("…")).toHaveLength(2);
  expect(pager.getByRole("button", { name: "Page 8", current: "page" })).toBeInTheDocument();
  fireEvent.click(pager.getByRole("button", { name: "Page 15" }));
  expect(onPageChange).toHaveBeenCalledWith(15);
});

it("filters scoped positions and links to the role without a query string", () => {
  render(workspace());
  const filters = screen.getByRole("form", { name: "Filter By" });
  fireEvent.click(within(filters).getByLabelText("Scheduled to close"));
  fireEvent.click(within(filters).getByRole("button", { name: "Apply filters" }));

  const summary = screen.getByRole("region", { name: "Position summary" });
  expect(within(summary).getByText("Scheduled to close").parentElement?.parentElement)
    .toHaveTextContent(/Scheduled to close\s*1/);
  expect(screen.getByRole("link", { name: "View posting for Infrastructure Developer" }))
    .toHaveAttribute("href", "/apply/engineering/infrastructure-developer");
  expect(screen.queryByRole("link", { name: "View posting for Platform Developer" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
  const open = within(screen.getByRole("table", { name: "Open positions" }));
  expect(open.getByRole("link", { name: "View posting for Platform Developer" })).toBeInTheDocument();
  expect(open.getByRole("link", { name: "View posting for Infrastructure Developer" })).toBeInTheDocument();
  expect(screen.queryByRole("table", { name: /Scheduled to Close/i })).not.toBeInTheDocument();
});
