import { render, screen } from "@testing-library/react";
import { DatabasePositions } from "@/features/recruitment/components/reviewer/DatabasePositions";
import ApplicantProfilePage from "@/features/recruitment/pages/applicant-profile";
import PositionsPage from "@/features/recruitment/pages/positions";
import ApplicantsPage from "@/features/recruitment/pages/applicants";
import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";
import { getAdminUser, getPositionsAccess, isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";

jest.mock("next/navigation", () => ({
  notFound: () => { throw new Error("not found"); },
  redirect: (url: string) => { throw new Error("redirected to " + url); },
}));
jest.mock("@/shared/lib/server", () => ({
  isRecruitmentPreviewEnabled: jest.fn(),
  requireAdmin: jest.fn(),
  getAdminUser: jest.fn(),
  getPositionsAccess: jest.fn(),
}));

const pages = [ApplicantsPage, ApplicantProfilePage];
const reviewer = "reviewer-academics";

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(requireAdmin).mockResolvedValue({
    id: "member",
    departmentIds: recruitmentFixtureSeed.departments.map(({ id }) => id),
  });
  jest.mocked(getAdminUser).mockResolvedValue(null);
});

it.each(pages)("requires admin access before evaluating the flag for %p", async (page) => {
  jest.mocked(requireAdmin).mockRejectedValue(new Error("not admin"));

  await expect(page({})).rejects.toThrow("not admin");
  expect(requireAdmin).toHaveBeenCalledWith("recruitment");
  expect(isRecruitmentPreviewEnabled).not.toHaveBeenCalled();
  expect(getAdminUser).not.toHaveBeenCalled();
});

it.each(pages)("hides the reviewer preview when the flag is off for %p", async (page) => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(false);

  await expect(page({})).rejects.toThrow("not found");
  expect(requireAdmin).toHaveBeenCalledWith("recruitment");
  expect(getAdminUser).not.toHaveBeenCalled();
});

it("binds list and detail to the signed-in account regardless of reviewer query parameters", async () => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(true);
  const posting = "00000000-0000-4000-8000-000000000101";
  const props = { searchParams: Promise.resolve({ reviewer, posting }) };

  expect((await ApplicantsPage(props)).props).toMatchObject({
    userId: "member",
    initialPostingId: posting,
  });
  expect((await ApplicantProfilePage()).props).toMatchObject({ userId: "member", detail: true });
});

it("opens the unfiltered review queue when the posting parameter is omitted", async () => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(true);
  const page = await ApplicantsPage({ searchParams: Promise.resolve({}) });
  expect(page.props).toMatchObject({ userId: "member", initialPostingId: undefined });
});

it.each([
  { posting: "" },
  { posting: "not-a-posting" },
  { posting: ["academics/researcher", "academics/researcher"] },
])("rejects an invalid or repeated posting parameter: %p", async (searchParams) => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(true);
  await expect(ApplicantsPage({ searchParams: Promise.resolve(searchParams) })).rejects.toThrow("not found");
});

it("checks the preview gate before attempting to resolve Positions grants", async () => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(false);
  await expect(PositionsPage()).rejects.toThrow("not found");
  expect(getPositionsAccess).not.toHaveBeenCalled();
  expect(requireAdmin).not.toHaveBeenCalled();
});

it("sends a visitor with an expired session to sign in", async () => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(true);
  jest.mocked(getPositionsAccess).mockResolvedValue({ status: "signed-out" });
  await expect(PositionsPage()).rejects.toThrow("redirected to /auth");
});

it("binds the Positions workspace to the verified account", async () => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(true);
  jest.mocked(getPositionsAccess).mockResolvedValue({ status: "granted", userId: "staff" });
  const page = await PositionsPage();
  expect(page.type).toBe(DatabasePositions);
  expect(page.key).toBe("staff");
  expect(requireAdmin).not.toHaveBeenCalled();
});

it.each(["unlinked", "inactive", "denied", "unavailable", "profile"] as const)(
  "keeps a signed-in visitor on Positions for %s without exposing a workspace",
  async (status) => {
    jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(true);
    jest.mocked(getPositionsAccess).mockResolvedValue({ status });
    jest.mocked(requireAdmin).mockRejectedValue(new Error("redirected to /auth"));
    const page = await PositionsPage();
    expect(page.type).not.toBe(DatabasePositions);
    expect(requireAdmin).not.toHaveBeenCalled();
    render(page);
    expect(screen.getByRole("button", { name: /check access again/i })).toBeInTheDocument();
    if (status === "unlinked")
      expect(screen.getByRole("link", { name: /profile/i })).toHaveAttribute("href", "/profile");
    if (status === "unavailable") expect(screen.getByRole("heading")).toHaveTextContent(/unavailable/i);
    if (status === "denied") expect(screen.getByRole("heading")).toHaveTextContent(/department access/i);
  },
);
