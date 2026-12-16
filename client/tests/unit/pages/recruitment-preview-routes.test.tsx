import ApplicantProfilePage from "@/features/recruitment/pages/applicant-profile";
import PositionsPage from "@/features/recruitment/pages/positions";
import ApplicantsPage from "@/features/recruitment/pages/applicants";
import { isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";

jest.mock("next/navigation", () => ({
  notFound: () => { throw new Error("not found"); },
}));
jest.mock("@/shared/lib/server", () => ({
  isRecruitmentPreviewEnabled: jest.fn(),
  requireAdmin: jest.fn(),
}));

const pages = [ApplicantsPage, ApplicantProfilePage, () => PositionsPage()];
const reviewer = "reviewer-academics";

beforeEach(() => {
  jest.resetAllMocks();
});

it.each(pages)("requires admin access before evaluating the flag for %p", async (page) => {
  jest.mocked(requireAdmin).mockRejectedValue(new Error("not admin"));

  await expect(page({})).rejects.toThrow("not admin");
  expect(isRecruitmentPreviewEnabled).not.toHaveBeenCalled();
});

it.each(pages)("hides the reviewer preview when the flag is off for %p", async (page) => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(false);

  await expect(page({ searchParams: Promise.resolve({ reviewer }) })).rejects.toThrow("not found");
});

it("preserves the synthetic reviewer across list and detail when the flag is on", async () => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(true);
  const props = { searchParams: Promise.resolve({ reviewer, posting: "workshop-developer" }) };

  expect((await ApplicantsPage(props)).props).toMatchObject({
    initialReviewerId: reviewer,
    initialPostingId: "workshop-developer",
    showReviewerSwitcher: true,
  });
  expect((await ApplicantProfilePage(props)).props).toMatchObject({ reviewerId: reviewer });
});
