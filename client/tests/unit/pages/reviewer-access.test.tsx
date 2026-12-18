import { fireEvent, render, screen } from "@testing-library/react";
import { isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import ApplicantsPage from "@/features/recruitment/pages/applicants";
import ApplicantProfilePage from "@/features/recruitment/pages/applicant-profile";
import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";

jest.mock("@/shared/lib/server", () => ({
  requireAdmin: jest.fn(),
  isRecruitmentPreviewEnabled: jest.fn(),
}));
const mockSession = jest.fn();
jest.mock("@/shared/lib/client", () => ({ useUser: () => mockSession() }));
jest.mock("next/navigation", () => ({
  useParams: () => ({ profile: "application" }),
}));

const originalFetch = global.fetch;
const http = jest.fn();
beforeEach(() => {
  jest.resetAllMocks();
  global.fetch = http;
  mockSession.mockReturnValue({ user: { id: "member" } });
  jest
    .mocked(requireAdmin)
    .mockResolvedValue({ id: "member", departmentIds: ["owner"] });
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(true);
});
afterEach(() => {
  global.fetch = originalFetch;
});

it("ignores a forged reviewer URL and never falls back to fixture data", async () => {
  http.mockResolvedValue({ ok: false, status: 403 });
  const params = {
    searchParams: Promise.resolve({
      reviewer: "reviewer-academics",
      posting: "platform-developer",
    }),
  };
  const { rerender } = render(await ApplicantsPage(params));
  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(http).toHaveBeenCalledWith(
    "/api/recruitment/reviews?page=1&sort=oldest",
    expect.objectContaining({
      headers: { "X-Expected-User-Id": "member" },
    }),
  );
  expect(screen.queryByLabelText("Reviewer scope")).not.toBeInTheDocument();
  expect(screen.queryByText("Alice Candidate")).not.toBeInTheDocument();
  rerender(await ApplicantProfilePage());
  expect(
    await screen.findByText("Unable to load applicant"),
  ).toBeInTheDocument();
  expect(http).toHaveBeenLastCalledWith(
    "/api/recruitment/reviews/application",
    expect.anything(),
  );
});

it("drops cached rows on a scope or account change", async () => {
  const { candidates, postings, applications } = recruitmentFixtureSeed;
  const row = {
    application: applications[0],
    candidate: candidates[0],
    posting: postings[0],
  };
  http
    .mockResolvedValueOnce({ ok: true, json: async () => ({ rows:[row], postings:[], total:1, interview:0, accepted:0, page:1, pages:1 }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ rows:[], postings:[], total:0, interview:0, accepted:0, page:1, pages:1 }) });
  const { rerender } = render(await ApplicantsPage({}));
  expect(await screen.findByText(row.candidate.name)).toBeInTheDocument();
  expect(screen.queryByLabelText(/Change status/)).not.toBeInTheDocument();
  jest
    .mocked(requireAdmin)
    .mockResolvedValue({ id: "member", departmentIds: ["other"] });
  rerender(await ApplicantsPage({}));
  expect(screen.queryByText(row.candidate.name)).not.toBeInTheDocument();
  await screen.findByText(/no applications found/i);
  mockSession.mockReturnValue({ user: { id: "other" } });
  rerender(await ApplicantsPage({}));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    /account changed/i,
  );
});

it("loads the next server page and starts at page one when filters change", async () => {
  const page = { rows: [], postings: [], total: 26, interview: 0, accepted: 0, pages: 2 };
  http
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ...page, page: 1 }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ...page, page: 2 }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ ...page, page: 1 }) });
  render(await ApplicantsPage({}));
  fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
  expect(await screen.findByText("Page 2 of 2")).toBeInTheDocument();
  expect(http).toHaveBeenLastCalledWith("/api/recruitment/reviews?page=2&sort=oldest", expect.anything());
  fireEvent.change(screen.getByLabelText("Search candidate or posting"), { target: { value: "Jordan" } });
  fireEvent.click(screen.getByRole("button", { name: /apply filters/i }));
  expect(await screen.findByText("Page 1 of 2")).toBeInTheDocument();
  expect(http).toHaveBeenLastCalledWith("/api/recruitment/reviews?page=1&sort=oldest&search=Jordan", expect.anything());
});
