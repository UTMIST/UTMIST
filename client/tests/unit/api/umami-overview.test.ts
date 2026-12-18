/** @jest-environment node */
import { GET } from "@/app/(frontend)/api/umami/overview/route";
import { getAdminUser } from "@/shared/lib/server";

jest.mock("@/shared/lib/server", () => ({ getAdminUser: jest.fn() }));

it("rechecks analytics access on every request, including after revocation", async () => {
  const fetch = jest
    .spyOn(global, "fetch")
    .mockResolvedValue(Response.json([]));
  try {
    const request = new Request("https://example.org/api/umami/overview");
    jest
      .mocked(getAdminUser)
      .mockImplementation(async (permission) =>
        permission === "analytics"
          ? { id: "analyst", departmentIds: [] }
          : null,
      );
    expect((await GET(request)).status).toBe(200);
    jest.mocked(getAdminUser).mockResolvedValue(null);
    expect((await GET(request)).status).toBe(403);
    expect(fetch).toHaveBeenCalledTimes(1);
  } finally {
    fetch.mockRestore();
  }
});
