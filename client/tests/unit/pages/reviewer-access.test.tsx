import { fireEvent, render, screen } from "@testing-library/react";
import ApplicantsPageClient from "@/features/recruitment/components/ApplicantsPageClient";
import ApplicantProfileClient from "@/features/recruitment/components/ApplicantProfileClient";
import { getAdminUser, isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import ApplicantsPage from "@/features/recruitment/pages/applicants";
import ApplicantProfilePage from "@/features/recruitment/pages/applicant-profile";
import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";

jest.mock("@/shared/lib/server", () => ({
  requireAdmin: jest.fn(),
  getAdminUser: jest.fn(),
  isRecruitmentPreviewEnabled: jest.fn(),
}));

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
