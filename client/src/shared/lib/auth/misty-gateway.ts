import "server-only";

import { isIP } from "node:net";
import { z } from "zod";

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);
const issuer = z.object({ issuer: z.string() });
const challenge = issuer.extend({
  challenge_id: z.string().uuid(),
  expires_in: z.number().int().positive().max(600),
});
const confirmation = issuer.extend({ person_id: z.string().uuid() });
const eligibility = issuer.extend({ active: z.boolean() });
const recruitmentAccess = eligibility.extend({
  department_ids: z.array(z.string().uuid()),
}).strict().refine(({ active, department_ids }) => active || department_ids.length === 0);
const cmsAccess = eligibility.extend({
  roles: z.array(z.string().max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)),
}).strict().refine(({ active, roles }) => active || roles.length === 0);

export class MistyLinkError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function mistyUnavailable() {
  return new MistyLinkError(503, "Misty verification is temporarily unavailable. Please try again later.");
}

export function invalidMistyChallenge() {
  return new MistyLinkError(400, "That code or request is invalid or expired. Check the code or request a new one.");
}

function runtimeIssuer() {
  if (process.env.NODE_ENV === "development") return "misty:local";
  if (process.env.VERCEL === "1" && process.env.VERCEL_ENV === "production") return "misty:production";
  if (process.env.VERCEL === "1" && process.env.VERCEL_ENV === "preview") return "misty:staging";
  return null;
}

export function getMistyClientIp(request: Request) {
  const issuer = runtimeIssuer();
  if (issuer === "misty:local") {
    const host = request.headers.get("host");
    const url = URL.parse(`http://${host ?? ""}`);
    if (url && url.host === host && LOOPBACK.has(url.hostname)) return "127.0.0.1";
  }
  if (issuer === "misty:staging" || issuer === "misty:production") {
    const ip = request.headers.get("x-vercel-forwarded-for");
    if (ip && isIP(ip)) return ip;
  }
  throw mistyUnavailable();
}

export function getMistyGateway() {
  const expectedIssuer = runtimeIssuer();
  const apiKey = process.env.MISTY_GATEWAY_API_KEY;
  if (!expectedIssuer || process.env.MISTY_EXPECTED_ISSUER !== expectedIssuer || !apiKey?.startsWith("gw_")) {
    throw mistyUnavailable();
  }

  const url = URL.parse(process.env.MISTY_GATEWAY_URL ?? "");
  const localOrigin = expectedIssuer === "misty:local" && url && LOOPBACK.has(url.hostname);
  if (!url || url.href !== `${url.origin}/` ||
    (expectedIssuer === "misty:local" ? !localOrigin : url.protocol !== "https:") ||
    !["https:", "http:"].includes(url.protocol)) {
    throw mistyUnavailable();
  }
  const origin = url.origin;
  const headers = { "X-API-Key": apiKey, "Accept": "application/json", "Content-Type": "application/json" };

  async function request<T extends { issuer: string }>(
    path: string,
    schema: z.ZodType<T>,
    expectedStatus: number,
    body?: Record<string, string>,
  ): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${origin}${path}`, {
        method: body ? "POST" : "GET",
        headers,
        body: body && JSON.stringify(body),
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw mistyUnavailable();
    }

    if (response.status === 400 && path === "/v1/auth/email/confirm") throw invalidMistyChallenge();
    if (response.status === 429) {
      throw new MistyLinkError(429, "Too many Misty requests. Wait a minute and try again.");
    }
    if (response.status !== expectedStatus) throw mistyUnavailable();

    const result = schema.safeParse(await response.json().catch(() => null));
    if (!result.success || result.data.issuer !== expectedIssuer) throw mistyUnavailable();
    return result.data;
  }

  return {
    issuer: expectedIssuer,
    verifyIssuer: () => request("/v1/auth/issuer", issuer, 200),
    start: (email: string, clientIp: string) => request("/v1/auth/email/start", challenge, 202, {
      email, client_ip: clientIp,
    }),
    confirm: (challengeId: string, code: string, clientIp: string) => request(
      "/v1/auth/email/confirm", confirmation, 200, { challenge_id: challengeId, code, client_ip: clientIp },
    ),
    recruitmentAccess: (personId: string) => request(
      `/v1/auth/people/${encodeURIComponent(personId)}/recruitment-access`, recruitmentAccess, 200,
    ),
    cmsAccess: (personId: string) => request(
      `/v1/auth/people/${encodeURIComponent(personId)}/cms-access`, cmsAccess, 200,
    ),
    status: (personId: string) => request(`/v1/auth/people/${encodeURIComponent(personId)}/status`, eligibility, 200),
  };
}
