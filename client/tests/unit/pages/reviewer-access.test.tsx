import { fireEvent, render, screen, within } from "@testing-library/react";
import ApplicantsPageClient from "@/features/recruitment/components/ApplicantsPageClient";
import ApplicantProfileClient from "@/features/recruitment/components/ApplicantProfileClient";
import PositionsPageClient from "@/features/recruitment/components/reviewer/PositionsPageClient";
import { getAdminUser, isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import ApplicantsPage from "@/features/recruitment/pages/applicants";
import ApplicantProfilePage from "@/features/recruitment/pages/applicant-profile";
import PositionsRoute from "@/features/recruitment/pages/positions";
import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";

jest.mock("@/shared/lib/server", () => ({
  requireAdmin: jest.fn(),
  getAdminUser: jest.fn(),
  isRecruitmentPreviewEnabled: jest.fn(),
}));

// Reviewer switching is confined to the explicit fixture demo.
const PositionsPage = (props?: { searchParams: Promise<{ reviewer: string[] }> }) =>
  PositionsRoute({ searchParams: Promise.resolve(props?.searchParams).then((params) => ({ ...params, demo: "1" })) });

const [engineering, academics] = recruitmentFixtureSeed.reviewers;
const academicAccess = { id: "member", departmentIds: [...academics.departmentIds] };

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(requireAdmin).mockResolvedValue(academicAccess);
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(true);
  jest.mocked(getAdminUser).mockResolvedValue(null);
});

it("limits all reviewer views and posting filters despite a forged URL", async () => {
  const params = {
    searchParams: Promise.resolve({
      reviewer: [engineering.id, academics.id],
      posting: "platform-developer",
    }),
  };
  const list = await ApplicantsPage(params);
  expect(list.props.reviewers).toEqual([academics]);
  expect(list.props.initialReviewerId).toBe(academics.id);
  expect((await ApplicantProfilePage(params)).props.reviewerId).toBe(academics.id);
  const positions = await PositionsPage(params);
  expect(positions.props.reviewers).toEqual([academics]);
  expect(positions.props.initialReviewerId).toBe(academics.id);

  render(list);
  expect(await screen.findByRole("button", { name: "Clear filters" })).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Alice Candidate" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(await screen.findByRole("link", { name: "Bob Candidate" })).toBeInTheDocument();
});

it("never falls back to a default reviewer for an unrelated department", async () => {
  jest.mocked(requireAdmin).mockResolvedValue({ id: "member", departmentIds: ["unrelated"] });
  expect((await ApplicantsPage()).type).not.toBe(ApplicantsPageClient);
  expect((await ApplicantProfilePage({})).type).not.toBe(ApplicantProfileClient);
  expect((await PositionsPage()).type).not.toBe(PositionsPageClient);
  expect(getAdminUser).not.toHaveBeenCalled();
});

it.each([undefined, `${academics.id}/`])("drops cached results when scope narrows with posting %p", async (posting) => {
  jest.mocked(requireAdmin).mockResolvedValueOnce({
    id: "member",
    departmentIds: [...engineering.departmentIds, ...academics.departmentIds],
  });
  const { rerender } = render(await ApplicantsPage());
  await screen.findByText("Alice Candidate");
  fireEvent.change(screen.getByLabelText("Reviewer scope"), { target: { value: academics.id } });
  await screen.findByText("Bob Candidate");

  jest.mocked(requireAdmin).mockResolvedValue({
    id: "member",
    departmentIds: [...engineering.departmentIds],
  });
  // An arbitrary posting filter must not preserve the previous reviewer state.
  rerender(await ApplicantsPage({ searchParams: Promise.resolve({ posting }) }));
  expect(screen.queryByText("Bob Candidate")).not.toBeInTheDocument();
  if (posting) fireEvent.click(await screen.findByRole("button", { name: "Clear filters" }));
  expect(await screen.findByText("Alice Candidate")).toBeInTheDocument();
  expect(screen.queryByText("Bob Candidate")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("Reviewer scope")).not.toBeInTheDocument();
});

it("limits counts and edits to the reviewed department even with wider management grants", async () => {
  jest.mocked(getAdminUser).mockResolvedValue({
    id: "member",
    departmentIds: [...engineering.departmentIds, ...academics.departmentIds],
  });
  const page = await PositionsPage();
  expect(getAdminUser).toHaveBeenCalledWith("managePostings");
  expect(page.props.editableDepartmentIds).toEqual(academics.departmentIds);
  render(page);
  const scope = screen.getByLabelText("Reviewer scope");
  expect(within(scope).getAllByRole("option")).toHaveLength(1);
  expect(scope).toHaveValue(academics.id);
  expect(screen.getByRole("button", { name: "New position" })).toBeEnabled();
  expect(screen.getByRole("link", { name: "View applicants for Workshop Developer" }))
    .toHaveAttribute("href", "/applicants?reviewer=reviewer-academics&posting=workshop-developer&demo=1");
  expect(screen.queryByText("Platform Developer")).not.toBeInTheDocument();
  const summary = screen.getByRole("region", { name: "Position summary" });
  expect(within(summary).getByText("Total applicants").parentElement?.parentElement)
    .toHaveTextContent(/Total applicants\s*1/);
});

it.each([
  null,
  { id: "member", departmentIds: [...engineering.departmentIds] },
  { ...academicAccess, id: "another-member" },
])("keeps positions read-only without matching management access (%p)", async (manager) => {
  jest.mocked(getAdminUser).mockResolvedValue(manager);
  render(await PositionsPage());
  expect(screen.getByRole("button", { name: "New position" })).toBeDisabled();
  expect(screen.getByRole("switch", { name: "Applications open for Workshop Developer" })).toBeDisabled();
  expect(screen.getByLabelText("Close date for Workshop Developer")).toBeDisabled();
});

it("keeps the Content preview available to its own synthetic department", async () => {
  jest.mocked(requireAdmin).mockResolvedValue({
    id: "member",
    departmentIds: ["00000000-0000-4000-8000-000000000103"],
  });
  render(await PositionsPage());
  expect(screen.getByRole("link", { name: "View applicants for Video Editor" }))
    .toHaveAttribute("href", "/applicants?reviewer=reviewer-content&posting=video-editor&demo=1");
  expect(screen.queryByText("Workshop Developer")).not.toBeInTheDocument();
});
