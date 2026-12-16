/** @jest-environment node */
import {
  AuthRetryableFetchError,
  AuthSessionMissingError,
  createClient as makeSupabaseClient,
} from "@supabase/supabase-js";
import { createClient, getAdminUser, isRecruitmentPreviewEnabled } from "@/shared/lib/server";
import {
  GET as getProfile,
  PATCH as patchProfile,
} from "@/app/(frontend)/api/recruitment/profile/route";
import { GET as listPositions } from "@/app/(frontend)/api/recruitment/positions/route";
import { GET as listPostings, POST as createPosting } from "@/app/(frontend)/api/recruitment/postings/route";
import {
  GET as readPosting,
  PATCH as patchPosting,
} from "@/app/(frontend)/api/recruitment/postings/[id]/route";

jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("@/shared/lib/server", () => ({
  createClient: jest.fn(),
  isRecruitmentPreviewEnabled: jest.fn(),
  getAdminUser: jest.fn(),
  ...jest.requireActual("@/shared/lib/supabase/recruitment"),
  ...jest.requireActual("@/shared/lib/auth/website-origin"),
}));

const id = "00000000-0000-4000-8000-000000000001";
const ctx = { params: Promise.resolve({ id }) };
const request = (method: string, body?: unknown) =>
  new Request("https://example.org", {
    method,
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json", origin: "https://example.org", host: "example.org" },
  });
const http = jest.fn();
const originalFetch = global.fetch;
const originalEnv = process.env;
afterEach(() => {
  global.fetch = originalFetch;
  process.env = originalEnv;
});
const db = makeSupabaseClient("https://example.org", "anon", {
  global: { fetch: http },
  auth: { persistSession: false, autoRefreshToken: false },
});
const identity = jest.spyOn(db.auth, "getUser");
const currentUser = {
  id,
  aud: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: "",
};
const profile = {
  id,
  name: "Candidate",
  email: "candidate@example.org",
  phone: null,
  year: null,
  location: null,
  education: null,
  resume_upload: null,
};
const posting = {
  title: "Researcher",
  departmentId: id,
  description: "Research role",
  summary: "Role",
  opensAt: "2026-12-01T00:00:00Z",
  closesAt: "2027-01-01T00:00:00Z",
  applicationUrl: "https://example.org/application",
  status: "open",
  questions: [{ id: "why", prompt: "Why?", required: true }],
};
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(true);
  jest.mocked(createClient).mockResolvedValue(db);
  jest.mocked(getAdminUser).mockResolvedValue(null);
  process.env = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: "https://example.org",
    SUPABASE_MISTY_SECRET_KEY: "server-key",
  };
  global.fetch = http;
  identity.mockResolvedValue({ data: { user: currentUser }, error: null });
});

it("binds reads and allowed profile edits to the signed-in candidate", async () => {
  http.mockResolvedValueOnce(Response.json([profile]));
  const response = await getProfile();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    id,
    name: profile.name,
    email: profile.email,
  });
  expect(response.headers.get("cache-control")).toContain("no-store");
  const read = new URL(http.mock.calls[0][0]);
  expect(read.pathname).toBe("/rest/v1/user");
  expect(read.searchParams.get("id")).toBe("eq." + id);

  http.mockResolvedValueOnce(Response.json([{ ...profile, phone: "5550100" }]));
  const updated = await patchProfile(request("PATCH", { phone: "5550100" }));
  expect(await updated.json()).toMatchObject({ id, phone: "5550100" });
  const [url, init] = http.mock.calls[1];
  expect(new URL(url).searchParams.get("id")).toBe("eq." + id);
  expect(JSON.parse(init.body)).toEqual({
    phone: "5550100",
    updated_at: expect.any(String),
  });
});

it.each([
  { id },
  { admin: true },
  { departmentIds: [id] },
  { email: "new@example.org" },
  { name: "  " },
  { education: { school: "University" } },
  {},
])("rejects invalid profile edits before writing", async (patch) => {
  expect((await patchProfile(request("PATCH", patch))).status).toBe(400);
  expect(http).not.toHaveBeenCalled();
});

it("reports a retryable Auth outage before reading or updating a profile", async () => {
  identity.mockResolvedValue({
    data: { user: null },
    error: new AuthRetryableFetchError("Connection failed", 503),
  });
  expect((await getProfile()).status).toBe(503);
  const response = await patchProfile(request("PATCH", { name: "Candidate" }));
  expect(response.status).toBe(503);
  expect(await response.json()).toMatchObject({ code: "unavailable" });
  expect(http).not.toHaveBeenCalled();
});

it("requires a session for profile access and admin access for edits to postings", async () => {
  identity.mockResolvedValue({
    data: { user: null },
    error: new AuthSessionMissingError(),
  });
  expect((await getProfile()).status).toBe(401);
  expect(
    (await patchProfile(request("PATCH", { name: "Candidate" }))).status,
  ).toBe(401);
  expect((await patchPosting(request("PATCH", posting), ctx)).status).toBe(403);
  expect(http).not.toHaveBeenCalled();
});

it("uses the window-filtered public view for both posting routes", async () => {
  const published = { ...posting, id, department: { id, name: "Academics" } };
  http.mockResolvedValueOnce(Response.json([published]));
  expect(await (await listPostings()).json()).toEqual([published]);
  http.mockResolvedValueOnce(Response.json([]));
  expect((await readPosting(request("GET"), ctx)).status).toBe(404);
  for (const [url] of http.mock.calls) {
    expect(new URL(url).pathname).toBe("/rest/v1/open_recruitment_postings");
  }
  expect(new URL(http.mock.calls[1][0]).searchParams.get("id")).toBe(
    "eq." + id,
  );
  expect(identity).not.toHaveBeenCalled();
});

it("updates the existing Jobs row and preserves its identity", async () => {
  jest.mocked(getAdminUser).mockResolvedValue({
    id,
    departmentIds: [id],
  });
  http.mockResolvedValueOnce(Response.json([{ id }]));
  const result = await patchPosting(request("PATCH", posting), ctx);
  expect(result.status).toBe(200);
  expect(getAdminUser).toHaveBeenCalledWith("managePostings");
  const [url, init] = http.mock.calls[0];
  expect(new URL(url).pathname).toBe("/rest/v1/rpc/edit_recruitment_posting");
  expect(init.method).toBe("POST");
  expect(JSON.parse(init.body)).toMatchObject({
    posting_id: id,
    department_ids: [id],
  });
  expect(JSON.parse(init.body).patch).toMatchObject({
    application_url: posting.applicationUrl,
    job_title: posting.title,
    department_id: id,
    questions: posting.questions,
  });
});

it("preserves omitted legacy fields during a partial posting edit", async () => {
  jest.mocked(getAdminUser).mockResolvedValue({
    id,
    departmentIds: [id],
  });
  http.mockResolvedValueOnce(Response.json([{ id }]));
  expect(
    (await patchPosting(request("PATCH", { departmentId: id }), ctx)).status,
  ).toBe(200);
  expect(JSON.parse(http.mock.calls[0][1].body).patch).toEqual({
    department_id: id,
  });
});

it("surfaces database validation when a partial edit conflicts with stored fields", async () => {
  jest.mocked(getAdminUser).mockResolvedValue({
    id,
    departmentIds: [id],
  });
  http.mockResolvedValueOnce(
    Response.json(
      { code: "23514", message: "check violation" },
      { status: 400 },
    ),
  );
  expect(
    (await patchPosting(request("PATCH", { status: "open" }), ctx)).status,
  ).toBe(400);
});

it.each([
  { applicationUrl: "invalid" },
  { applicationUrl: "https://999.999.999.999/apply" },
  { applicationUrl: "https://forms..example.org/apply" },
  { departmentId: "unknown" },
  { opensAt: posting.closesAt },
  { questions: [...posting.questions, ...posting.questions] },
])("rejects invalid posting edits", async (change) => {
  jest.mocked(getAdminUser).mockResolvedValue({
    id,
    departmentIds: [id],
  });
  expect(
    (await patchPosting(request("PATCH", { ...posting, ...change }), ctx))
      .status,
  ).toBe(400);
  expect(http).not.toHaveBeenCalled();
});

it("rejects transfers outside the posting manager's grants and hides inaccessible sources", async () => {
  jest.mocked(getAdminUser).mockResolvedValue({ id, departmentIds: [id] });
  const other = "00000000-0000-4000-8000-000000000002";
  expect(
    (await patchPosting(request("PATCH", { departmentId: other }), ctx)).status,
  ).toBe(403);
  expect(http).not.toHaveBeenCalled();
  http.mockResolvedValueOnce(Response.json([]));
  expect(
    (await patchPosting(request("PATCH", { title: "New title" }), ctx)).status,
  ).toBe(404);
});

it("returns a conflict for a department or question change after applications arrive", async () => {
  jest.mocked(getAdminUser).mockResolvedValue({ id, departmentIds: [id] });
  http.mockResolvedValueOnce(Response.json({ code: "PT409", message: "conflict" }, { status: 409 }));
  expect((await patchPosting(request("PATCH", { questions: [] }), ctx)).status).toBe(409);
});

const other = "00000000-0000-4000-8000-000000000002";
const creation = {
  departmentId: id,
  title: posting.title,
  summary: posting.summary,
  description: posting.description,
  applicationUrl: posting.applicationUrl,
  closesAt: posting.closesAt,
};

it("publishes only into a currently managed department", async () => {
  expect((await createPosting(request("POST", creation))).status).toBe(403);
  jest.mocked(getAdminUser).mockResolvedValue({ id, departmentIds: [other] });
  expect((await createPosting(request("POST", creation))).status).toBe(403);
  jest.mocked(getAdminUser).mockResolvedValue({ id, departmentIds: [id] });
  const foreign = request("POST", creation);
  foreign.headers.set("origin", "https://elsewhere.example.org");
  expect((await createPosting(foreign)).status).toBe(403);
  for (const change of [{ departmentIds: [other] }, { applicationUrl: "http://example.org" }, { title: "" }]) {
    expect((await createPosting(request("POST", { ...creation, ...change }))).status).toBe(400);
  }
  expect(http).not.toHaveBeenCalled();
  http.mockResolvedValueOnce(Response.json([{ id: other }]));
  const result = await createPosting(request("POST", creation));
  expect(result.status).toBe(201);
  expect(await result.json()).toEqual({ id: other });
  expect(new URL(http.mock.calls[0][0]).pathname).toBe("/rest/v1/rpc/create_recruitment_posting");
  expect(JSON.parse(http.mock.calls[0][1].body)).toEqual({ department_ids: [id], posting: creation });
});

it("sends independent current grants to the staff query and rejects revoked or mismatched access", async () => {
  const access = jest.mocked(getAdminUser);
  access.mockImplementation(async permission => ({
    id, departmentIds: permission === "review" ? [id] : [other],
  }));
  http.mockResolvedValueOnce(Response.json({ departments: [], positions: [] }));
  const response = await listPositions(request("GET"));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(new URL(http.mock.calls[0][0]).pathname).toBe("/rest/v1/rpc/recruitment_positions");
  expect(JSON.parse(http.mock.calls[0][1].body)).toEqual({ review_ids: [id], management_ids: [other] });
  access.mockResolvedValue(null);
  expect((await listPositions(request("GET"))).status).toBe(403);
  access.mockResolvedValueOnce({ id, departmentIds: [id] })
    .mockResolvedValueOnce({ id: other, departmentIds: [other] });
  expect((await listPositions(request("GET"))).status).toBe(403);
  expect(http).toHaveBeenCalledTimes(1);
});

it("keeps recruitment reads and writes behind the preview gate even with active grants", async () => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(false);
  jest.mocked(getAdminUser).mockResolvedValue({ id, departmentIds: [id] });
  expect((await getProfile()).status).toBe(404);
  expect((await patchProfile(request("PATCH", { phone: "" }))).status).toBe(404);
  expect((await listPostings()).status).toBe(404);
  expect((await readPosting(request("GET"), ctx)).status).toBe(404);
  expect((await listPositions(request("GET"))).status).toBe(404);
  expect((await createPosting(request("POST", creation))).status).toBe(404);
  expect((await patchPosting(request("PATCH", { status: "closed" }), ctx)).status).toBe(404);
  expect(getAdminUser).not.toHaveBeenCalled();
  expect(http).not.toHaveBeenCalled();
});

it("denies staff requests from a previous account even if both can manage the same department", async () => {
  jest.mocked(getAdminUser).mockResolvedValue({ id, departmentIds: [id] });
  const stale = (method: string, body?: unknown) => {
    const req = request(method, body);
    req.headers.set("X-Expected-User-Id", other);
    return req;
  };
  expect((await listPositions(stale("GET"))).status).toBe(403);
  expect((await createPosting(stale("POST", creation))).status).toBe(403);
  expect((await patchPosting(stale("PATCH", { status: "closed" }), ctx)).status).toBe(403);
  expect(http).not.toHaveBeenCalled();
});
