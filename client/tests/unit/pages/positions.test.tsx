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

it("paginates each tab after sorting and filtering while keeping counts across pages", () => {
  const [{ posting }] = adapter.listReviewerPostings(engineering.id);
  const rows = Array.from({ length: 26 }, (_, index) => {
    const number = index + 1;
    const closesAt = new Date(Date.UTC(2027, 0, number)).toISOString();
    return [
      { posting: { ...posting, id: recruitmentId("posting", `open-${number}`), title: `Open role ${number}`, closesAt }, applicantCount: 1 },
      { posting: { ...posting, id: recruitmentId("posting", `closed-${number}`), title: `Closed role ${number}`, closesAt, status: PostingStatus.Closed }, applicantCount: 0 },
    ];
  }).flat();
  render(workspace(engineering, true, rows));

  const panel = () => within(screen.getByRole("tabpanel"));
  const pager = () => within(screen.getByRole("navigation", { name: "Position pages" }));
  expect(screen.getByRole("tab", { name: /Open\s*26/, selected: true })).toBeInTheDocument();
  expect(within(screen.getByRole("table", { name: "Open positions" })).getAllByRole("row")).toHaveLength(26);
  expect(panel().queryByText("Open role 26")).not.toBeInTheDocument();
  expect(pager().getByRole("button", { name: "Page 1", current: "page" })).toBeInTheDocument();
  fireEvent.click(pager().getByRole("button", { name: "Page 2" }));
  expect(pager().getByRole("status")).toHaveTextContent("Page 2 of 2");
  expect(pager().getByRole("button", { name: "Page 2", current: "page" })).toBeInTheDocument();
  expect(panel().getByText("Open role 26")).toBeInTheDocument();
  expect(panel().queryByText("Open role 1")).not.toBeInTheDocument();
  fireEvent.click(pager().getByRole("button", { name: "Page 1" }));
  expect(panel().getByText("Open role 1")).toBeInTheDocument();
  fireEvent.click(pager().getByRole("button", { name: "Page 2" }));

  fireEvent.change(screen.getByLabelText("Sort by close date"), { target: { value: "latest" } });
  expect(pager().getByRole("status")).toHaveTextContent("Page 1 of 2");
  expect(panel().getByText("Open role 26")).toBeInTheDocument();
  expect(panel().queryByText("Open role 1")).not.toBeInTheDocument();
  fireEvent.click(pager().getByRole("button", { name: "Page 2" }));
  fireEvent.click(screen.getByRole("tab", { name: /Closed\s*26/ }));
  expect(pager().getByRole("status")).toHaveTextContent("Page 1 of 2");
  expect(panel().getByText("Closed role 26")).toBeInTheDocument();
  expect(panel().queryByText("Closed role 1")).not.toBeInTheDocument();

  fireEvent.click(pager().getByRole("button", { name: "Page 2" }));
  const filters = within(screen.getByRole("form", { name: "Filter By" }));
  fireEvent.change(filters.getByLabelText("Position"), { target: { value: "closed-26" } });
  fireEvent.click(filters.getByRole("button", { name: "Apply filters" }));
  expect(panel().getByText("Closed role 26")).toBeInTheDocument();
  expect(screen.queryByRole("navigation", { name: "Position pages" })).not.toBeInTheDocument();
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
