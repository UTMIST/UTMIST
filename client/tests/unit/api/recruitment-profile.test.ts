/** @jest-environment node */
import { PATCH } from "@/app/(frontend)/api/recruitment/profile/route";

const mockUpdate = jest.fn();
jest.mock("@/shared/lib/server", () => ({
  isRecruitmentPreviewEnabled: async () => true,
  createClient: async () => ({
    auth: {
      getUser: async () => ({ data: { user: { id: "current" } }, error: null }),
    },
  }),
}));
jest.mock("@/features/recruitment/adapters/candidate-posting-data", () => ({
  createCandidatePostingAdapter: () => ({ updateCandidate: mockUpdate }),
}));

function save(expectedUser: string) {
  return PATCH(
    new Request("https://example.org/api/recruitment/profile", {
      method: "PATCH",
      headers: {
        "X-Expected-User-Id": expectedUser,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ phone: "" }),
    }),
  );
}

beforeEach(() => jest.clearAllMocks());

it("rejects stale drafts before the adapter writes to a different session", async () => {
  const response = await save("previous");
  expect(response.status).toBe(409);
  expect(mockUpdate).not.toHaveBeenCalled();
});

it("writes the matching draft to the authenticated user", async () => {
  mockUpdate.mockResolvedValue({ id: "current", phone: "" });
  expect((await save("current")).status).toBe(200);
  expect(mockUpdate).toHaveBeenCalledWith("current", { phone: "" });
});
