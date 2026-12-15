import ApplicantsPageClient from "@/features/recruitment/components/ApplicantsPageClient";
import ApplicantProfileClient from "@/features/recruitment/components/ApplicantProfileClient";
import { requireAdmin } from "@/shared/lib/server";
import ApplicantsPage from "@/features/recruitment/pages/applicants";
import ApplicantProfilePage from "@/features/recruitment/pages/applicant-profile";
import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";

jest.mock("@/shared/lib/server", () => ({ requireAdmin: jest.fn() }));

it("restricts both reviewer views to the verified departments despite a forged reviewer URL", async () => {
  const [engineering, academics] = recruitmentFixtureSeed.reviewers;
  jest.mocked(requireAdmin).mockResolvedValue({
    id: "member",
    departmentIds: [...academics.departmentIds],
  });
  const params = {
    searchParams: Promise.resolve({ reviewer: engineering.id }),
  };
  const list = await ApplicantsPage(params);
  expect(list.props.reviewers).toEqual([academics]);
  expect(list.props.initialReviewerId).toBe(academics.id);
  expect((await ApplicantProfilePage(params)).props.reviewerId).toBe(
    academics.id,
  );
});

it("never falls back to a default reviewer for an unrelated department", async () => {
  jest
    .mocked(requireAdmin)
    .mockResolvedValue({ id: "member", departmentIds: ["unrelated"] });
  const list = await ApplicantsPage();
  const detail = await ApplicantProfilePage({});
  expect(list.type).not.toBe(ApplicantsPageClient);
  expect(detail.type).not.toBe(ApplicantProfileClient);
});
