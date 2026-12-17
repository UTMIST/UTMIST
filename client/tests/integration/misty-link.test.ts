/** @jest-environment node */

import { createServerClient } from "@supabase/ssr";
import { getAdminUser, requireAdmin } from "@/shared/lib/auth/guards";
import { PayloadUsers } from "@/cms/collections/PayloadUsers";
import { getMistyRecruitmentAccess, getMistyRecruitmentStatus, getMistyCmsAccess } from "@/shared/lib/auth/misty-membership";
import { GET, POST } from "@/app/(frontend)/api/auth/misty/route";
import { POST as signOutWebsite } from "@/app/(frontend)/api/auth/signout/route";
import { evaluateFlag } from "@/shared/lib/flags/server";
import { createClient } from "@/shared/lib/supabase/server";

jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("@supabase/ssr");
jest.mock("next/headers", () => ({ cookies: async () => ({ getAll: () => [], set: jest.fn() }) }));
jest.mock("@/shared/lib/supabase/server");
jest.mock("@/shared/lib/flags/server", () => ({ evaluateFlag: jest.fn() }));
jest.mock("@/shared/lib/server", () => ({
  ...jest.requireActual("@/shared/lib/flags/misty"),
  ...jest.requireActual("@/shared/lib/auth/misty-membership"),
  ...jest.requireActual("@/shared/lib/auth/misty-gateway"),
  ...jest.requireActual("@/shared/lib/auth/website-origin"),
}));

const origin = "https://preview.example.test";
const userId = "35942e21-b040-4865-b392-7837fdf4dd37";
const otherUserId = "7ed190b8-7537-4a48-adaf-33318bce371c";
const sessionId = "1e85d31a-286e-40fb-95b1-9069ee9d16ee";
const personId = "58cbeb30-c17f-4391-b7f0-86ee030629ae";
const challengeId = "6333d52d-d1bd-4730-86ad-428e31437477";
const validCode = "004321";
const issuer = "misty:staging";

const auth = { getUser: jest.fn(), getClaims: jest.fn() };
const gateway = jest.fn<Promise<Response>, [Request]>();
const rows = new Map<string, Record<string, unknown>>();
const originalEnv = process.env;

function signIn(id: string | null = userId, session = sessionId) {
  auth.getUser.mockResolvedValue({ data: { user: id ? { id } : null }, error: null });
  auth.getClaims.mockResolvedValue({ data: { claims: { sub: id, session_id: session } }, error: null });
}

async function handleSupabase(request: Request) {
  const url = new URL(request.url);
  expect(url.pathname).toBe("/rest/v1/website_misty_links");
  expect(request.headers.get("apikey")).toBe("test-db-secret");
  if (request.method === "POST") {
    const { user_id } = await request.json();
    expect(request.headers.get("prefer")).toContain("resolution=ignore-duplicates");
    if (!rows.has(user_id)) rows.set(user_id, { user_id, revision: "initial", person_id: null });
    return new Response(null, { status: 201 });
  }

  const id = url.searchParams.get("user_id")?.replace(/^eq\./, "");
  const row = id ? rows.get(id) : undefined;
  if (request.method === "GET") return Response.json(row ? [row] : []);

  const values = await request.json();
  const revision = url.searchParams.get("revision");
  if (!row || (revision && revision !== `eq.${row.revision}`)) return Response.json([]);
  if (values.person_id && [...rows.values()].some((other) => other !== row && other.person_id === values.person_id)) {
    return Response.json({ code: "23505", message: "internal duplicate details" }, { status: 409 });
  }
  Object.assign(row, values);
  return Response.json([{ user_id: id }]);
}

function post(body: object, headers: Record<string, string> = {}) {
  return POST(new Request("http://next-internal.example.test/api/auth/misty", {
    method: "POST",
    headers: {
      Host: new URL(origin).host,
      Origin: origin,
      "Content-Type": "application/json",
      "x-vercel-forwarded-for": "192.0.2.23",
      ...headers,
    },
    body: JSON.stringify(body),
  }));
}

const start = () => post({ action: "start", email: " Member@Example.com " });
const confirm = (code = validCode) => post({ action: "confirm", challengeId, code });

beforeEach(() => {
  process.env = {
    ...originalEnv,
    VERCEL: "1",
    VERCEL_ENV: "preview",
    NEXT_PUBLIC_SUPABASE_URL: "https://supabase.example.test",
    SUPABASE_MISTY_SECRET_KEY: "test-db-secret",
    MISTY_GATEWAY_URL: "https://misty.example.test",
    MISTY_EXPECTED_ISSUER: issuer,
    MISTY_GATEWAY_API_KEY: "gw_test",
  };
  rows.clear();
  jest.clearAllMocks();
  jest.mocked(evaluateFlag).mockImplementation(async (flag) => flag === "MISTMatch");
  gateway.mockReset();
  signIn();
  jest.mocked(createClient).mockResolvedValue({ auth } as unknown as Awaited<ReturnType<typeof createClient>>);
  let redeemed = false;
  gateway.mockImplementation(async (request) => {
    const path = new URL(request.url).pathname;
    expect(request.headers.get("X-API-Key")).toBe("gw_test");
    expect(request.redirect).toBe("error");
    if (path === "/v1/auth/issuer") return Response.json({ issuer });
    if (path.endsWith("/start")) {
      expect(await request.json()).toEqual({ email: "member@example.com", client_ip: "192.0.2.23" });
      redeemed = false;
      return Response.json({ issuer, challenge_id: challengeId, expires_in: 600 }, { status: 202 });
    }
    if (path.endsWith("/confirm")) {
      const body = await request.json();
      expect(body).toEqual({ challenge_id: challengeId, client_ip: "192.0.2.23", code: expect.any(String) });
      if (redeemed || body.code !== validCode) return Response.json({}, { status: 400 });
      redeemed = true;
      return Response.json({ issuer, person_id: personId, email: "member@example.com" });
    }
    if (path === `/v1/auth/people/${personId}/cms-access`) {
      return Response.json({ issuer, active: true, roles: [] });
    }
    expect(path).toBe(`/v1/auth/people/${personId}/status`);
    return Response.json({ issuer, active: true });
  });
  jest.spyOn(global, "fetch").mockImplementation((input, init) => {
    const request = new Request(input, init);
    expect(request.cache).toBe("no-store");
    return request.url.startsWith("https://misty.example.test/") ? gateway(request) : handleSupabase(request);
  });
});

afterEach(() => {
  process.env = originalEnv;
  jest.restoreAllMocks();
});

it("returns uncached 404s without touching auth, storage or Misty when both flags are off", async () => {
  jest.mocked(evaluateFlag).mockResolvedValue(false);

  const responses = await Promise.all([GET(), start(), confirm(), post({ action: "unlink" })]);
  for (const response of responses) {
    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  }
  expect(evaluateFlag).toHaveBeenCalledWith("MISTMatch");
  expect(createClient).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

it.each(["MISTMatch", "CMS-Access"])("links the current website user with only %s enabled", async (enabled) => {
  jest.mocked(evaluateFlag).mockImplementation(async (flag) => flag === enabled);
  const started = await start();
  expect(started.status).toBe(202);
  expect(await started.json()).toEqual({ challengeId });
  expect(await (await GET()).json()).toEqual({ linked: false, status: "unlinked" });

  const confirmed = await confirm();
  expect(confirmed.status).toBe(200);
  expect(confirmed.headers.get("Cache-Control")).toBe("no-store");
  expect(await confirmed.json()).toEqual({ linked: true, status: "active" });
  expect(await (await GET()).json()).toEqual({ linked: true, status: "active" });
  expect(rows.get(userId)).toMatchObject({ user_id: userId, person_id: personId, issuer, challenge_id: null });
  expect(JSON.stringify(rows.get(userId))).not.toMatch(/004321|member@example\.com|gw_test|admin/);
  gateway.mockClear();
  expect((await confirm()).status).toBe(400);
  expect(gateway).not.toHaveBeenCalled();
});

it("rejects signed-out access and requests from another origin", async () => {
  signIn(null);
  expect((await GET()).status).toBe(401);
  expect((await start()).status).toBe(401);
  expect((await confirm()).status).toBe(401);
  expect((await post({ action: "unlink" })).status).toBe(401);
  signIn();
  expect((await post({ action: "unlink" }, { Origin: "https://other.example.test" })).status).toBe(403);
  expect((await post({ action: "unlink" }, { Origin: "http://preview.example.test" })).status).toBe(403);
  expect(fetch).not.toHaveBeenCalled();
});

it("binds a confirmation to the original user and Supabase session across sign-ins", async () => {
  await start();
  signIn(userId, "c549efa5-fe6b-4dc0-adfe-3306177472d1");
  expect((await confirm()).status).toBe(400);
  signIn(otherUserId);
  expect((await confirm()).status).toBe(400);
  expect(gateway).toHaveBeenCalledTimes(2);
  signIn();
  expect((await confirm()).status).toBe(200);
});

it("accepts the original code after a cooldown resend returns a different, nonredeemable challenge", async () => {
  const throttledId = "0ac70bd0-8159-49ce-a628-c2d05d4956ff";
  expect(await (await start()).json()).toEqual({ challengeId });
  gateway.mockResolvedValueOnce(Response.json({ issuer }));
  gateway.mockResolvedValueOnce(Response.json({ issuer, challenge_id: throttledId, expires_in: 600 }, { status: 202 }));
  const resent = await start();
  expect(resent.status).toBe(202);
  expect(await resent.json()).toEqual({ challengeId: throttledId });

  gateway.mockImplementationOnce(async (request) => {
    expect(await request.json()).toMatchObject({ challenge_id: throttledId, code: validCode });
    return Response.json({}, { status: 400 });
  });
  expect((await post({ action: "confirm", challengeId: throttledId, code: validCode })).status).toBe(400);
  signIn(userId, "c549efa5-fe6b-4dc0-adfe-3306177472d1");
  expect((await confirm()).status).toBe(400);

  signIn();
  expect((await confirm()).status).toBe(200);
  expect(rows.get(userId)).toMatchObject({ challenge_id: null, previous_challenges: [] });
});

it("uses Vercel's client address and rejects a browser-supplied address", async () => {
  const input = { action: "start", email: "member@example.com" };
  expect((await post({ ...input, client_ip: "203.0.113.2" })).status).toBe(400);
  expect((await post(input, { "x-vercel-forwarded-for": "", "x-forwarded-for": "203.0.113.2" })).status).toBe(503);
  expect((await post(input, { "x-forwarded-for": "203.0.113.2" })).status).toBe(202);
  expect(gateway).toHaveBeenCalledTimes(2);
});

it("rejects incorrect and expired codes and keeps the API error generic", async () => {
  await start();
  const wrong = await confirm("000000");
  expect(wrong.status).toBe(400);
  expect(await wrong.text()).not.toContain("000000");
  const row = rows.get(userId)!;
  row.challenge_expires_at = new Date(0).toISOString();
  expect((await confirm()).status).toBe(400);
  expect(row.person_id).toBeNull();
  expect(gateway).toHaveBeenCalledTimes(3);
});

it.each(["preflight", "start", "confirm", "status"])("denies an unexpected gateway issuer at %s", async (step) => {
  const mismatch = { issuer: "misty:production", challenge_id: challengeId, expires_in: 600, person_id: personId, active: true };
  if (step === "preflight" || step === "start") {
    if (step === "start") gateway.mockResolvedValueOnce(Response.json({ issuer }));
    gateway.mockResolvedValueOnce(Response.json(mismatch, { status: step === "start" ? 202 : 200 }));
    expect((await start()).status).toBe(503);
    expect(gateway).toHaveBeenCalledTimes(step === "start" ? 2 : 1);
  } else {
    await start();
    if (step === "status") gateway.mockResolvedValueOnce(Response.json({ issuer, person_id: personId }));
    gateway.mockResolvedValueOnce(Response.json(mismatch));
    expect((await confirm()).status).toBe(503);
  }
  expect(rows.get(userId)?.person_id).toBeNull();
});

it("denies inactive membership during confirmation and on subsequent checks", async () => {
  await start();
  gateway.mockResolvedValueOnce(Response.json({ issuer, person_id: personId }));
  gateway.mockResolvedValueOnce(Response.json({ issuer, active: false }));
  expect((await confirm()).status).toBe(403);
  expect(rows.get(userId)?.person_id).toBeNull();

  await start();
  expect((await confirm()).status).toBe(200);
  gateway.mockResolvedValueOnce(Response.json({ issuer, active: false }));
  expect(await (await GET()).json()).toEqual({ linked: true, status: "inactive" });
  expect(await (await GET()).json()).toEqual({ linked: true, status: "active" });
});

it("fails closed during gateway errors and lets the same website user unlink", async () => {
  gateway.mockRejectedValueOnce(new Error("secret details"));
  const failed = await start();
  expect(failed.status).toBe(503);
  expect(await failed.text()).not.toContain("secret details");
  await start();
  expect((await confirm()).status).toBe(200);

  gateway.mockResolvedValueOnce(Response.json({}, { status: 429 }));
  expect(await (await GET()).json()).toEqual({ linked: true, status: "unavailable" });
  delete process.env.MISTY_GATEWAY_API_KEY;
  expect((await post({ action: "unlink" })).status).toBe(204);
  expect(rows.get(userId)).toMatchObject({ user_id: userId, person_id: null, challenge_id: null });
  expect(await (await GET()).json()).toEqual({ linked: false, status: "unavailable" });
});

it("refuses conflicting links and requires fresh verification after unlinking", async () => {
  await start();
  await confirm();
  expect((await start()).status).toBe(409);
  signIn(otherUserId);
  await start();
  expect((await confirm()).status).toBe(409);
  expect(rows.get(userId)?.person_id).toBe(personId);

  signIn();
  await post({ action: "unlink" });
  signIn(otherUserId);
  expect((await confirm()).status).toBe(400);
  await start();
  expect((await confirm()).status).toBe(200);
});

it("blocks an in-flight confirmation from restoring an unlinked identity", async () => {
  await start();
  gateway.mockImplementationOnce(async () => {
    expect((await post({ action: "unlink" })).status).toBe(204);
    return Response.json({ issuer, person_id: personId });
  });
  expect((await confirm()).status).toBe(409);
  expect(await (await GET()).json()).toEqual({ linked: false, status: "unlinked" });
});

it("keeps CMS authentication disabled when only MISTMatch is on", async () => {
  rows.set(userId, { user_id: userId, person_id: personId, issuer });
  await expect(getMistyCmsAccess()).resolves.toBeNull();
  expect(createClient).not.toHaveBeenCalled();
  expect(gateway).not.toHaveBeenCalled();
});

it("allows analytics with both flags off and rechecks the production grant on every request", async () => {
  const productionIssuer = "misty:production";
  process.env.VERCEL_ENV = "production";
  process.env.MISTY_EXPECTED_ISSUER = productionIssuer;
  jest.mocked(evaluateFlag).mockResolvedValue(false);
  const profile = { id: userId, calendly: "https://calendly.com/example" };
  const single = jest.fn().mockResolvedValue({ data: profile, error: null });
  jest.mocked(createClient).mockResolvedValue({
    auth,
    from: () => ({ select: () => ({ eq: () => ({ single }) }) }),
  } as unknown as Awaited<ReturnType<typeof createClient>>);
  const link = { user_id: userId, person_id: personId, issuer: productionIssuer };
  const grant = { issuer: productionIssuer, active: true, roles: ["analytics"] };
  gateway.mockImplementation(async (request) => {
    expect(new URL(request.url).pathname).toBe(`/v1/auth/people/${personId}/cms-access`);
    expect(request.cache).toBe("no-store");
    return Response.json(grant);
  });

  await expect(getAdminUser("analytics")).resolves.toBeNull();
  rows.set(userId, { ...link, issuer });
  await expect(getAdminUser("analytics")).resolves.toBeNull();
  rows.set(userId, link);
  await expect(getMistyCmsAccess()).resolves.toBeNull();
  await expect(getAdminUser("recruitment")).resolves.toBeNull();
  expect(gateway).not.toHaveBeenCalled();

  const access = { ...profile, departmentIds: [] };
  await expect(getAdminUser("analytics")).resolves.toEqual(access);
  gateway.mockResolvedValueOnce(Response.json({ ...grant, roles: ["analytics", "engineering-page"] }));
  await expect(requireAdmin("analytics")).resolves.toEqual(access);
  await expect(getMistyCmsAccess()).resolves.toBeNull();
  for (const denied of [
    { ...grant, roles: ["engineering-page"] },
    { ...grant, roles: [] },
    { ...grant, issuer },
    { ...grant, active: false, roles: [] },
  ]) {
    gateway.mockResolvedValueOnce(Response.json(denied));
    await expect(getAdminUser("analytics")).resolves.toBeNull();
  }
  gateway.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(getAdminUser("analytics")).resolves.toBeNull();
  expect(gateway).toHaveBeenCalledTimes(7);
});

it("reads fresh CMS roles for the linked website account and denies stale or unavailable grants", async () => {
  jest.mocked(evaluateFlag).mockImplementation(async (flag) => flag === "CMS-Access");
  rows.set(userId, { user_id: userId, person_id: personId, issuer });
  gateway.mockImplementation(async (request) => {
    expect(new URL(request.url).pathname).toBe(`/v1/auth/people/${personId}/cms-access`);
    return Response.json({ issuer, active: true, roles: ["engineering-page"] });
  });
  await expect(getMistyCmsAccess()).resolves.toEqual({ userId, roles: ["engineering-page"] });
  gateway.mockResolvedValueOnce(Response.json({ issuer, active: true, roles: [] }));
  await expect(getMistyCmsAccess()).resolves.toEqual({ userId, roles: [] });
  gateway.mockResolvedValueOnce(Response.json({ issuer: "misty:production", active: true, roles: ["engineering-page"] }));
  await expect(getMistyCmsAccess()).resolves.toBeNull();
  gateway.mockResolvedValueOnce(Response.json({ issuer, active: false, roles: [] }));
  await expect(getMistyCmsAccess()).resolves.toBeNull();
  gateway.mockResolvedValueOnce(Response.json({}, { status: 503 }));
  await expect(getMistyCmsAccess()).resolves.toBeNull();

  gateway.mockClear();
  signIn(otherUserId);
  await expect(getMistyCmsAccess()).resolves.toBeNull();
  expect(gateway).not.toHaveBeenCalled();
});

it.each([
  { active: true, roles: ["engineering-page"], enabled: true, mistMatch: true, canEdit: true },
  { active: true, roles: ["engineering-page"], enabled: true, canEdit: true },
  { active: true, roles: ["analytics"], enabled: true, canEdit: false },
  { active: true, roles: ["unknown-role"], enabled: true, canEdit: false },
  { active: true, roles: ["proofs"], enabled: true, canEdit: false },
  { active: true, roles: [], enabled: true, canEdit: false },
  { active: false, roles: [], enabled: true, canEdit: false },
  { active: true, roles: ["engineering-page"], enabled: false, canEdit: false },
])("shows website editing only with a current recognized grant and an enabled CMS (%j)", async ({
  active, roles, enabled, mistMatch = !enabled, canEdit,
}) => {
  rows.set(userId, { user_id: userId, person_id: personId, issuer });
  jest.mocked(evaluateFlag).mockImplementation(async (flag) =>
    (flag === "MISTMatch" && mistMatch) || (flag === "CMS-Access" && enabled),
  );
  gateway.mockImplementation(async (request) => {
    const path = new URL(request.url).pathname;
    if (path === `/v1/auth/people/${personId}/cms-access`) {
      return Response.json({ issuer, active, roles });
    }
    expect(path).toBe(`/v1/auth/people/${personId}/status`);
    return Response.json({ issuer, active: true });
  });

  const response = await GET();
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(await response.json()).toEqual({
    linked: true, status: "active", ...(canEdit ? { canEditWebsite: true } : {}),
  });
  expect(gateway).toHaveBeenCalledTimes(enabled ? 2 : 1);
});

it("provisions a Payload identity with CMS alone and only for recognized live grants", async () => {
  jest.mocked(evaluateFlag).mockImplementation(async (flag) => flag === "CMS-Access");
  rows.set(userId, { user_id: userId, person_id: personId, issuer });
  const configuration = PayloadUsers.auth;
  if (!configuration || typeof configuration !== "object") throw new Error("Missing Payload auth configuration");
  const authenticate = configuration.strategies?.[0]?.authenticate;
  if (!authenticate) throw new Error("Missing Misty CMS auth strategy");

  const find = jest.fn().mockResolvedValue({ docs: [] });
  const create = jest.fn().mockResolvedValue({ id: 7, email: `${userId}@website-account.invalid` });
  const args = { payload: { find, create }, headers: new Headers() } as unknown as Parameters<typeof authenticate>[0];
  gateway.mockResolvedValueOnce(Response.json({ issuer, active: true, roles: ["proofs"] }));
  await expect(authenticate(args)).resolves.toEqual({ user: null });
  expect(find).not.toHaveBeenCalled();
  expect(create).not.toHaveBeenCalled();

  gateway.mockResolvedValueOnce(Response.json({ issuer, active: true, roles: ["engineering-page"] }));
  await expect(authenticate(args)).resolves.toMatchObject({
    user: { id: 7, collection: "cms-users", _strategy: "misty-website-session", cmsRoles: ["engineering-page"] },
  });
  expect(create).toHaveBeenCalledWith(expect.objectContaining({
    collection: "cms-users",
    data: { email: `${userId}@website-account.invalid` },
  }));

  gateway.mockResolvedValueOnce(Response.json({ issuer, active: true, roles: [] }));
  await expect(authenticate(args)).resolves.toEqual({ user: null });
  expect(create).toHaveBeenCalledTimes(1);
});

it("requires a new website sign-in when the editor reopens the CMS after logout", async () => {
  jest.mocked(evaluateFlag).mockImplementation(async (flag) => flag === "CMS-Access");
  rows.set(userId, { user_id: userId, person_id: personId, issuer });
  gateway.mockResolvedValueOnce(Response.json({ issuer, active: true, roles: ["engineering-page"] }));
  const configuration = PayloadUsers.auth;
  const authenticate = typeof configuration === "object" && configuration.strategies?.[0]?.authenticate;
  if (!authenticate) throw new Error("Missing Misty CMS auth strategy");
  const payload = {
    find: jest.fn().mockResolvedValue({ docs: [{ id: 7, email: `${userId}@website-account.invalid` }] }),
  };
  const args = { payload, headers: new Headers() } as unknown as Parameters<typeof authenticate>[0];
  await expect(authenticate(args)).resolves.toMatchObject({ user: { id: 7, collection: "cms-users" } });

  const signOut = jest.fn()
    .mockResolvedValueOnce({ error: new Error("auth temporarily unavailable") })
    .mockImplementationOnce(async () => {
      signIn(null);
      return { error: null };
    });
  jest.mocked(createServerClient).mockReturnValue({
    auth: { signOut },
  } as unknown as ReturnType<typeof createServerClient>);
  expect((await signOutWebsite()).status).toBe(500);
  expect((await signOutWebsite()).status).toBe(200);

  gateway.mockClear();
  await expect(authenticate(args)).resolves.toEqual({ user: null });
  expect(gateway).not.toHaveBeenCalled();
  expect(payload.find).toHaveBeenCalledTimes(1);
});

it("binds fresh recruitment grants to the linked person and fails closed on revocation", async () => {
  await expect(getMistyRecruitmentAccess()).resolves.toBeNull();
  rows.set(userId, { user_id: userId, person_id: personId, issuer });
  const grants = { issuer, active: true, department_ids: [otherUserId, challengeId] };
  gateway.mockImplementationOnce(async (request) => {
    expect(new URL(request.url).pathname).toBe(`/v1/auth/people/${personId}/recruitment-access`);
    expect(request.cache).toBe("no-store");
    return Response.json(grants);
  });
  await expect(getMistyRecruitmentAccess()).resolves.toEqual({
    userId, departmentIds: [otherUserId, challengeId],
  });
  for (const response of [
    { ...grants, issuer: "misty:production" }, { ...grants, active: false },
    { ...grants, department_ids: ["*"] }, { ...grants, department_ids: ["invalid"] },
    { issuer, active: true, review: [otherUserId], manage_postings: [challengeId] },
    { ...grants, admin: true }, { ...grants, department_ids: [] },
  ]) {
    gateway.mockResolvedValueOnce(Response.json(response));
    await expect(getMistyRecruitmentAccess()).resolves.toBeNull();
  }
  gateway.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await expect(getMistyRecruitmentAccess()).resolves.toBeNull();
  rows.set(userId, { user_id: userId, person_id: personId, issuer: "misty:production" });
  await expect(getMistyRecruitmentAccess()).resolves.toBeNull();
});

it("waits for a delayed Misty response before deciding recruitment access", async () => {
  rows.set(userId, { user_id: userId, person_id: personId, issuer });
  const started = Promise.withResolvers<void>();
  const pending = Promise.withResolvers<Response>();
  gateway.mockImplementationOnce(() => {
    started.resolve();
    return pending.promise;
  });
  const result = getMistyRecruitmentAccess();
  await started.promise;
  const settled = jest.fn();
  void result.then(settled);
  await new Promise((resolve) => setTimeout(resolve, 30));
  expect(settled).not.toHaveBeenCalled();
  pending.resolve(Response.json({ issuer, active: true, department_ids: [challengeId] }));
  await expect(result).resolves.toEqual({ userId, departmentIds: [challengeId] });
});

it("distinguishes missing recruitment setup from a signed-out session or absent permission", async () => {
  signIn(null);
  await expect(getMistyRecruitmentStatus()).resolves.toEqual({ status: "signed-out" });
  signIn();
  await expect(getMistyRecruitmentStatus()).resolves.toEqual({ status: "unlinked" });
  rows.set(userId, { user_id: userId, person_id: personId, issuer });
  for (const status of [403, 404, 503]) {
    gateway.mockResolvedValueOnce(new Response(null, { status }));
    await expect(getMistyRecruitmentStatus()).resolves.toEqual({ status: "unavailable" });
  }
  gateway.mockResolvedValueOnce(Response.json({ issuer, active: false, department_ids: [] }));
  await expect(getMistyRecruitmentStatus()).resolves.toEqual({ status: "inactive" });
  gateway.mockResolvedValueOnce(Response.json({ issuer, active: true, department_ids: [] }));
  await expect(getMistyRecruitmentStatus()).resolves.toEqual({ status: "denied" });
  rows.set(userId, { user_id: userId, person_id: personId, issuer: "misty:production" });
  await expect(getMistyRecruitmentStatus()).resolves.toEqual({ status: "unavailable" });
});
