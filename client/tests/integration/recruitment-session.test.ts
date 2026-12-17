/** @jest-environment node */
import { NextRequest } from "next/server";
import { updateSession } from "@/shared/lib/server";

jest.mock("@supabase/ssr", () => ({
  createServerClient: () => ({
    auth: { getUser: async () => ({ data: { user: null } }) },
  }),
}));

it.each([
  "/api/recruitment/postings",
  "/api/recruitment/postings/00000000-0000-4000-8000-000000000001",
  "/api/recruitment/positions",
  "/api/recruitment/profile",
])("lets the route handle signed-out access to %s", async (path) => {
  const response = await updateSession(
    new NextRequest(new URL(path, "https://example.org")),
  );
  expect(response.headers.get("x-middleware-next")).toBe("1");
});

it.each(["/api/applications", "/api/recruitment/reviewers", "/applicants"])(
  "keeps the sign-in redirect on %s",
  async (path) => {
    const response = await updateSession(
      new NextRequest(new URL(path, "https://example.org")),
    );
    expect(response.headers.get("location")).toBe("https://example.org/auth");
  },
);
