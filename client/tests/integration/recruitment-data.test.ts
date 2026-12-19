/** @jest-environment node */
import { PDFDocument } from "pdf-lib";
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
import { GET as receipt, POST as submit } from "@/app/(frontend)/api/recruitment/applications/route";
import { GET as listReviews } from "@/app/(frontend)/api/recruitment/reviews/route";
import { GET as readReview } from "@/app/(frontend)/api/recruitment/reviews/[id]/route";
import { GET as readResume } from "@/app/(frontend)/api/recruitment/reviews/[id]/resume/route";
import { POST as exportReviews } from "@/app/(frontend)/api/recruitment/reviews/export/route";
import { GET as listPositions } from "@/app/(frontend)/api/recruitment/positions/route";
import { GET as listPostings, POST as createPosting } from "@/app/(frontend)/api/recruitment/postings/route";
import {
  GET as readPosting,
  PATCH as patchPosting,
} from "@/app/(frontend)/api/recruitment/postings/[id]/route";

jest.mock("server-only", () => ({}), { virtual: true });
const mockAfter = jest.fn<void, [() => Promise<void>]>();
jest.mock("next/server", () => ({
  ...jest.requireActual("next/server"),
  after: (task: () => Promise<void>) => mockAfter(task),
}));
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
  { name: "Robin Anne van Example", firstName: "Robin Anne" },
  { name: "Unmatched", firstName: "Robin Anne", lastName: "van Example" },
  { education: { school: "University" } },
  {},
])("rejects invalid profile edits before writing", async (patch) => {
  expect((await patchProfile(request("PATCH", patch))).status).toBe(400);
  expect(http).not.toHaveBeenCalled();
});

it("stores and reads separately entered candidate names", async () => {
  const name = "Robin Anne van Example";
  const firstName = "Robin Anne";
  const lastName = "van Example";
  const stored = { ...profile, name, first_name: firstName, last_name: lastName };
  http.mockResolvedValueOnce(Response.json([stored])).mockResolvedValueOnce(Response.json([stored]));

  const updated = await patchProfile(request("PATCH", { name, firstName, lastName }));
  expect(updated.status).toBe(200);
  expect(await updated.json()).toMatchObject({ name, firstName, lastName });
  expect(JSON.parse(http.mock.calls[0][1].body)).toEqual({
    name, first_name: firstName, last_name: lastName, updated_at: expect.any(String),
  });

  expect(await (await getProfile()).json()).toMatchObject({ name, firstName, lastName });
  http.mockResolvedValueOnce(Response.json([{ ...stored, name: "Robin Lee" }]));
  expect(await (await getProfile()).json()).toEqual({ id, name: "Robin Lee", email: profile.email });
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
  expect(await (await listPostings(new Request("https://example.org"))).json()).toEqual([published]);
  http.mockResolvedValueOnce(Response.json([]));
  expect((await readPosting(request("GET"), ctx)).status).toBe(404);
  for (const [url] of http.mock.calls) {
    expect(new URL(url).pathname).toBe("/rest/v1/open_recruitment_postings_with_resume_requirement");
  }
  expect(new URL(http.mock.calls[1][0]).searchParams.get("id")).toBe(
    "eq." + id,
  );
  expect(identity).not.toHaveBeenCalled();
});

it("loads a single open posting by its public path", async () => {
  const published = { ...posting, id, applicationPath: "academics/researcher" };
  http.mockResolvedValueOnce(Response.json([published]));
  const result = await listPostings(new Request("https://example.org?posting=academics%2Fresearcher"));
  expect(result.status).toBe(200);
  expect(await result.json()).toEqual(published);
  const lookup = new URL(http.mock.calls[0][0]);
  expect(lookup.pathname).toBe("/rest/v1/open_recruitment_postings_with_resume_requirement");
  expect(lookup.searchParams.get("applicationPath")).toBe("eq.academics/researcher");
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
  expect(getAdminUser).toHaveBeenCalledWith("recruitment");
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

it("uses one fresh Recruitment lookup for postings and counts and rejects revocation", async () => {
  const access = jest.mocked(getAdminUser);
  access.mockResolvedValueOnce({ id, departmentIds: [id, other] });
  http.mockResolvedValueOnce(Response.json({ departments: [], positions: [] }));
  const response = await listPositions(request("GET"));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(new URL(http.mock.calls[0][0]).pathname).toBe("/rest/v1/rpc/recruitment_positions");
  expect(JSON.parse(http.mock.calls[0][1].body)).toEqual({ department_ids: [id, other] });
  expect(access).toHaveBeenCalledTimes(1);
  expect(access).toHaveBeenCalledWith("recruitment");
  access.mockResolvedValue(null);
  expect((await listPositions(request("GET"))).status).toBe(403);
  expect(http).toHaveBeenCalledTimes(1);
});

it("keeps recruitment reads and writes behind the preview gate even with active grants", async () => {
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValue(false);
  jest.mocked(getAdminUser).mockResolvedValue({ id, departmentIds: [id] });
  expect((await getProfile()).status).toBe(404);
  expect((await patchProfile(request("PATCH", { phone: "" }))).status).toBe(404);
  expect((await listPostings(new Request("https://example.org"))).status).toBe(404);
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

const profileSnapshot = {
  id, name:"Jordan Example", email:"jordan@example.org", phone:"", year:"PEY",
  education:{school:"School",fieldOfStudy:"Math",graduationYear:"2028"},
};
const native = {
  id:other, title:posting.title, summary:"Summary", description:"Details", status:"open",
  opensAt:posting.opensAt,closesAt:posting.closesAt,applicationUrl:null,
  department:{id,name:"Engineering"}, questions:posting.questions,
};
const answers = [{questionId:"why",answer:"private response"}];
const formRequest = (changes:object={},file?:File) => {
  const body = new FormData();
  body.set("application",JSON.stringify({profile:profileSnapshot,posting:native,answers,...changes}));
  if(file) body.set("resume",file);
  return new Request("https://example.org",{method:"POST",body,headers:{
    host:"example.org",origin:"https://example.org","X-Expected-User-Id":id,
  }});
};
const saved = {id:other,submittedAt:"2026-12-17T12:00:00Z"};
const row = {
  ...saved,candidate:profileSnapshot,posting:native,answers,hasResume:true,
  note:"=SUM(1,2)",decision:null,interview:"PENDING",
};

it("emails the stored application to the verified account after submission succeeds", async () => {
  process.env.RESEND_API_KEY = "test-resend-key";
  process.env.RECRUITMENT_FROM_EMAIL = "UTMIST Recruitment <recruitment@example.org>";
  identity.mockResolvedValueOnce({ data: { user: {
    ...currentUser, email: profileSnapshot.email, email_confirmed_at: "2026-12-16T10:00:00Z",
  } }, error: null });
  http.mockResolvedValueOnce(Response.json({ ...saved, created: true }))
    .mockResolvedValueOnce(Response.json({
      profile: { ...profileSnapshot, name: "Saved Applicant" }, posting: native,
      answers: [{ questionId: "why", answer: "Saved answer with <b>literal markup</b> and **literal asterisks**" }], hasResume: true, submittedAt: saved.submittedAt,
    }))
    .mockResolvedValueOnce(Response.json({ id: "provider-email" }))
    .mockResolvedValueOnce(Response.json(null));

  const result = await submit(formRequest());
  expect(result.status).toBe(201);
  expect(await result.json()).toEqual({ ...saved, created: true });
  expect(http).toHaveBeenCalledTimes(1);
  expect(mockAfter).toHaveBeenCalledTimes(1);
  await mockAfter.mock.calls[0][0]();

  const [claimUrl, claim] = http.mock.calls[1];
  expect(new URL(claimUrl).pathname).toBe("/rest/v1/rpc/claim_recruitment_application_confirmation");
  expect(JSON.parse(claim.body)).toEqual({ candidate_id: id, application_id: saved.id, verified_email: profileSnapshot.email });
  const [providerUrl, delivery] = http.mock.calls[2];
  expect(providerUrl).toBe("https://api.resend.com/emails");
  expect(delivery.headers["Idempotency-Key"]).toBe(`recruitment-confirmation/${saved.id}`);
  const message = JSON.parse(delivery.body);
  expect(message).toMatchObject({ to: [profileSnapshot.email], from: process.env.RECRUITMENT_FROM_EMAIL });
  expect(message.subject).toEqual(expect.any(String));
  for (const expected of [
    "Saved Applicant", profileSnapshot.email, "PEY", "School", "Math", "2028", "Why?", "Saved answer", "PDF attached",
  ])
    expect(message.text).toContain(expected);
  expect(message.text).not.toMatch(/private response|\{\{/);
  expect(message.text).not.toContain(saved.id);
  expect(message.text).toMatch(/7:00 a\.m\.(?=\s)/);
  expect(message.html).toMatch(/7:00 a\.m\.(?=\s|<br>)/);
  expect(message.html).toContain("<strong>Submitted Profile</strong>");
  expect(message.html).toContain("<strong>Application Answers</strong>");
  expect(message.html).toContain("Contacts: <a href=");
  expect(message.html).toContain("Saved answer with &lt;b&gt;literal markup&lt;/b&gt;");
  expect(message.html).toContain("**literal asterisks**");
  expect(message.text).not.toContain("**Submitted Profile**");
  expect(message.html).not.toContain("<b>literal markup</b>");
  expect(message.html).toMatch(/Facebook<\/a><br>\s*<br>\s*<img src="cid:utmist-logo" alt="UTMIST"/);
  expect(message.text).not.toContain("cid:utmist-logo");
  expect(message.attachments).toEqual([{
    filename: "utmist-signature.png",
    content_type: "image/png",
    content_id: "utmist-logo",
    content: expect.stringMatching(/^iVBORw0KGgo/),
  }]);
  expect(new URL(http.mock.calls[3][0]).pathname).toBe("/rest/v1/rpc/mark_recruitment_application_confirmation_sent");
});

it("skips confirmation email when the authenticated address has not been verified", async () => {
  process.env.RESEND_API_KEY = "test-resend-key";
  process.env.RECRUITMENT_FROM_EMAIL = "recruitment@example.org";
  identity.mockResolvedValueOnce({ data: { user: { ...currentUser, email: profileSnapshot.email } }, error: null });
  http.mockResolvedValueOnce(Response.json({ ...saved, created: true }));
  expect((await submit(formRequest())).status).toBe(201);
  expect(mockAfter).not.toHaveBeenCalled();
  expect(http).toHaveBeenCalledTimes(1);
});

it("retries delivery from the receipt and leaves rejected email eligible for a later attempt", async () => {
  process.env.RESEND_API_KEY = "test-resend-key";
  process.env.RECRUITMENT_FROM_EMAIL = "recruitment@example.org";
  identity.mockResolvedValueOnce({ data: { user: {
    ...currentUser, email: profileSnapshot.email, email_confirmed_at: "2026-12-16T10:00:00Z",
  } }, error: null });
  http.mockResolvedValueOnce(Response.json([saved]))
    .mockResolvedValueOnce(Response.json({
      profile: profileSnapshot, posting: native, answers, hasResume: false, submittedAt: saved.submittedAt,
    }))
    .mockResolvedValueOnce(Response.json({ message: "Provider unavailable" }, { status: 503 }));
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  try {
    const result = await receipt(new Request("https://example.org?posting=" + other, {
      headers: { "X-Expected-User-Id": id },
    }));
    expect(await result.json()).toEqual(saved);
    await mockAfter.mock.calls[0][0]();
    expect(http).toHaveBeenCalledTimes(3);
    expect(new URL(http.mock.calls[2][0]).hostname).toBe("api.resend.com");
    expect(log).toHaveBeenCalledWith("Recruitment confirmation email delivery failed.");
  } finally {
    log.mockRestore();
  }
});

it("requires the flag, verified candidate, matching account and same origin",async()=>{
  jest.mocked(isRecruitmentPreviewEnabled).mockResolvedValueOnce(false);
  expect((await submit(formRequest())).status).toBe(404);
  identity.mockResolvedValueOnce({data:{user:null},error:new AuthSessionMissingError()});
  expect((await submit(formRequest())).status).toBe(401);
  const foreign=formRequest();
  foreign.headers.set("origin","https://other.example.org");
  expect((await submit(foreign)).status).toBe(403);
  expect((await submit(formRequest({profile:{...profileSnapshot,id:other}}))).status).toBe(409);
  expect(http).not.toHaveBeenCalled();
});

it("rejects invalid answers, extra privileges and mislabeled or oversized attachments",async()=>{
  for(const fields of [
    {answers:[]},{answers:[{questionId:"why",answer:"  "}]},{answers:[...answers,...answers]},
    {answers:[{questionId:"other",answer:"a"}]},{departmentId:other},{notes:"not allowed"},
    {posting},{profile:{...profileSnapshot,education:{...profileSnapshot.education,school:""}}},
  ]) expect((await submit(formRequest(fields))).status).toBe(400);
  for(const file of [
    new File(["not a PDF"],"cv.pdf",{type:"application/pdf"}),
    new File(["%PDF-1.7\n%%EOF"],"cv.pdf",{type:"application/pdf"}),
    new File(["%PDF-1.7\n%%EOF"],"cv.pdf",{type:"text/plain"}),
    new File(["%PDF-1.7",new Uint8Array(2*1024*1024),"%%EOF"],"cv.pdf",{type:"application/pdf"}),
  ]) expect((await submit(formRequest({},file))).status).toBe(400);
  expect(http).not.toHaveBeenCalled();
});

it("returns a resume validation error from the database requirement", async () => {
  http.mockResolvedValueOnce(Response.json({ code: "PT422", message: "Resume required" }, { status: 422 }));
  const posting = { ...native, resumeRequired: true };
  const response = await submit(formRequest({ posting }));
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ error: "Attach a PDF resume to apply for this position." });
  expect(JSON.parse(http.mock.calls[0][1].body)).toMatchObject({ expected_posting: posting, pdf_base64: null });
});

it("looks up a candidate's receipt by the published posting path", async () => {
  http.mockResolvedValueOnce(Response.json({ id: other, applicationPath: "engineering/role" }))
    .mockResolvedValueOnce(Response.json([saved]));
  const result = await receipt(new Request("https://example.org?posting=engineering%2Frole", {
    headers: { "X-Expected-User-Id": id },
  }));
  expect(await result.json()).toEqual(saved);
  expect(JSON.parse(http.mock.calls[0][1].body)).toEqual({ posting_key: "engineering/role" });
  expect(JSON.parse(http.mock.calls[1][1].body)).toEqual({ candidate_id: id, posting_id: other });
});

it("resolves review links only within the reviewer's current department scope", async () => {
  jest.mocked(getAdminUser).mockResolvedValue({ id, departmentIds: [other] });
  http.mockResolvedValueOnce(Response.json(null));
  const reviewKey = "review-1234567890abcdef12345678";
  const result = await readReview(request("GET"), { params: Promise.resolve({ id: reviewKey }) });
  expect(result.status).toBe(404);
  expect(http).toHaveBeenCalledTimes(1);
  expect(JSON.parse(http.mock.calls[0][1].body)).toEqual({ department_ids: [other], review_key: reviewKey });
});

it("returns no ID or private response on failure, then one stable receipt on retries",async()=>{
  http.mockResolvedValueOnce(Response.json({code:"XX000",message:answers[0].answer},{status:500}));
  const failed=await submit(formRequest());
  expect(failed.status).toBe(503);
  expect(await failed.text()).not.toMatch(/private response|"id"/);
  const document=await PDFDocument.create();
  document.addPage();
  const pdf=Buffer.from(await document.save());
  for(const created of [true,false]){
    http.mockResolvedValueOnce(Response.json({...saved,created}));
    const result=await submit(formRequest({},new File([pdf],"cv.pdf",{type:"application/pdf"})));
    expect(result.status).toBe(created?201:200);
    expect(await result.json()).toEqual({...saved,created});
  }
  expect(JSON.parse(http.mock.calls[1][1].body)).toEqual({
    candidate_id:id,posting_id:other,expected_profile:profileSnapshot,expected_posting:native,
    responses:answers,pdf_base64:Buffer.from(pdf).toString("base64"),
  });
  http.mockResolvedValueOnce(Response.json([saved]));
  const result=await receipt(new Request("https://example.org?posting="+other,{headers:{"X-Expected-User-Id":id}}));
  expect(await result.json()).toEqual(saved);
  expect(JSON.parse(http.mock.calls[3][1].body)).toEqual({candidate_id:id,posting_id:other});
});

it("rejects ordinary members on every reviewer surface including direct download",async()=>{
  const read = request("GET");
  for(const response of [await listReviews(read),await readReview(read,ctx),await readResume(read,ctx),
    await exportReviews(request("POST",[other]))]) expect(response.status).toBe(403);
  expect(getAdminUser).toHaveBeenCalledTimes(4);
  expect(http).not.toHaveBeenCalled();
});

it("scopes detail, download, list and CSV to fresh grants and neutralizes spreadsheet formulas",async()=>{
  const read = request("GET");
  jest.mocked(getAdminUser).mockResolvedValue({id,departmentIds:[id]});
  http.mockResolvedValueOnce(Response.json({
    rows:[{...row,answers:[],note:null}], postings:[], total:26, interview:0, accepted:0, page:2, pages:2,
  }))
    .mockResolvedValueOnce(Response.json([row]))
    .mockResolvedValueOnce(Response.json(Buffer.from("pdf").toString("base64")))
    .mockResolvedValueOnce(Response.json([row]))
    .mockResolvedValueOnce(Response.json([row]));
  const queue = new Request("https://example.org?search=Jordan&year=pey&hasResume=true&page=2&sort=newest");
  const list=await listReviews(queue);
  expect(list.headers.get("Cache-Control")).toContain("no-store");
  const page = await list.json();
  expect(page).toMatchObject({ total:26, page:2, pages:2, rows:[{application:{answers:[]}}] });
  expect(JSON.stringify(page)).not.toMatch(/private response|SUM/);
  expect(await (await readReview(read,ctx)).json()).toMatchObject({application:{answers},internalNote:row.note});
  const file=await readResume(read,ctx);
  expect(file.headers.get("Content-Disposition")).toContain('filename="Jordan_Example_resume.pdf"');
  expect(await file.text()).toEqual("pdf");
  const csv=await exportReviews(request("POST",[other,id]));
  const text=await csv.text();
  expect(text).toContain("Jordan Example");
  expect(text).toContain("'=SUM(1,2)");
  expect(text).not.toContain("private response");
  expect(text.trim().split("\r\n")).toHaveLength(2);
  expect(http.mock.calls.map(([,init])=>JSON.parse(init.body))).toEqual([
    {department_ids:[id],filters:{search:"Jordan",program:"",years:["pey"],hasResume:true},page_number:2,oldest_first:false},
    {department_ids:[id],application_id:id},
    {department_ids:[id],application_id:id}, {department_ids:[id],application_id:id},
    {department_ids:[id],export_ids:[other,id]},
  ]);
  expect(String(http.mock.calls[0][0])).toContain("/rpc/recruitment_review_page");
  jest.mocked(getAdminUser).mockResolvedValue({id,departmentIds:[other]});
  http.mockResolvedValueOnce(Response.json([])).mockResolvedValueOnce(Response.json(null)).mockResolvedValueOnce(Response.json([]));
  expect((await readReview(read,ctx)).status).toBe(404);
  expect((await readResume(read,ctx)).status).toBe(404);
  jest.mocked(getAdminUser).mockResolvedValue(null);
  expect((await exportReviews(request("POST",[other]))).status).toBe(403);
});
