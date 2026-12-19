import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server.node";
import ApplicantsLayout from "@/app/(frontend)/applicants/layout";
import { PositionsWorkspace } from "@/features/recruitment/components/reviewer/PositionsPageClient";
import { getDefaultReviewerFixtureAdapter, recruitmentReviewers } from "@/features/recruitment/components/reviewer/reviewer-utils";
import { candidatePreviewSeed } from "@/features/recruitment/components/candidate/video-editor-fixture";

jest.mock("next/navigation", () => ({
  usePathname: () => "/applicants/positions",
}));

const adapter = getDefaultReviewerFixtureAdapter();
const [engineering, academics] = recruitmentReviewers;

function workspace(reviewer = engineering, editable = true) {
  const departments = candidatePreviewSeed.departments.filter(({ id }) => reviewer.departmentIds.includes(id));
  return (
    <ApplicantsLayout>
      <PositionsWorkspace
        now={Date.parse("2026-11-01T15:00:00.000Z")}
        departments={departments}
        positions={adapter.listReviewerPostings(reviewer.id).map(({ posting, applicantCount }) => ({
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
  expect(screen.getByRole("switch", { name: "Applications open for Workshop Developer" })).toBeDisabled();
});

it("filters scoped positions and links to the role without a query string", () => {
  render(workspace());
  const nav = screen.getByRole("navigation", { name: "Reviewer workspace" });
  expect(within(nav).getByRole("link", { name: "Applications" })).toHaveAttribute("href", "/applicants");
  expect(within(nav).getByRole("link", { name: "Positions" })).toHaveAttribute("aria-current", "page");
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
  expect(screen.getByRole("link", { name: "View posting for Platform Developer" })).toBeInTheDocument();
});
