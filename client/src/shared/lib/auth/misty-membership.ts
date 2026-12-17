import "server-only";

import { randomUUID } from "node:crypto";
import { createMistyServerClient } from "../supabase/misty";
import { z } from "zod";
import { createClient } from "../supabase/server";
import { getMistyClientIp, getMistyGateway, invalidMistyChallenge, MistyLinkError, mistyUnavailable } from "./misty-gateway";
import { evaluateFlag } from "../flags/server";
import type { MistyMembership } from "./types";

type PendingChallenge = { id: string; sessionId: string; expiresAt: string };

type LinkRow = {
  user_id: string;
  person_id: string | null;
  issuer: string | null;
  linked_at: string | null;
  challenge_id: string | null;
  challenge_session_id: string | null;
  challenge_expires_at: string | null;
  previous_challenges: PendingChallenge[];
  revision: string;
};

type LinkUpdate = Partial<Omit<LinkRow, "user_id">>;
type MistyDatabase = {
  public: {
    Tables: {
      website_misty_links: {
        Row: LinkRow;
        Insert: Pick<LinkRow, "user_id">;
        Update: LinkUpdate;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
  };
};

const clearedChallenges = {
  challenge_id: null,
  challenge_session_id: null,
  challenge_expires_at: null,
  previous_challenges: [],
} satisfies LinkUpdate;

function pendingChallenges(link: LinkRow, now: number): PendingChallenge[] {
  const { challenge_id: id, challenge_session_id: sessionId, challenge_expires_at: expiresAt } = link;
  const previous = link.previous_challenges ?? [];
  const challenges = id && sessionId && expiresAt ? [...previous, { id, sessionId, expiresAt }] : previous;
  return challenges.filter((challenge) => Date.parse(challenge.expiresAt) > now);
}

async function getWebsiteSession() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || user.is_anonymous) {
    throw new MistyLinkError(401, "Sign in to your website account to manage Misty verification.");
  }
  return { supabase, userId: user.id };
}

async function getChallengeSession() {
  const { supabase, userId } = await getWebsiteSession();
  const { data, error } = await supabase.auth.getClaims();
  const sessionId = z.string().uuid().safeParse(data?.claims.session_id);
  if (error || data?.claims.sub !== userId || !sessionId.success) {
    throw new MistyLinkError(401, "Sign in again to verify your Misty account.");
  }
  return { userId, sessionId: sessionId.data };
}

function getLinkTable() {
  return createMistyServerClient<MistyDatabase>().from("website_misty_links");
}

async function readLink(table: ReturnType<typeof getLinkTable>, userId: string) {
  const { data, error } = await table.select("*").eq("user_id", userId).maybeSingle();
  if (error) throw mistyUnavailable();
  return data;
}

async function updateLink(
  table: ReturnType<typeof getLinkTable>,
  link: LinkRow,
  update: LinkUpdate,
) {
  // A new challenge or unlink can supersede a gateway request while it is in flight.
  const { data, error } = await table.update({ ...update, revision: randomUUID() })
    .eq("user_id", link.user_id).eq("revision", link.revision).select("user_id").maybeSingle();
  if (error?.code === "23505") {
    throw new MistyLinkError(409, "This Misty account is already linked to another website account.");
  }
  if (error) throw mistyUnavailable();
  if (!data) throw new MistyLinkError(409, "Misty verification changed in another request. Refresh the page and try again.");
}

/** A member-only operation must check for an active result on the server. */
export async function getMistyMembership(): Promise<MistyMembership> {
  const { userId } = await getWebsiteSession();
  const link = await readLink(getLinkTable(), userId);
  try {
    const gateway = getMistyGateway();
    if (!link?.person_id) return { linked: false, status: "unlinked" };
    if (link.issuer !== gateway.issuer) throw mistyUnavailable();
    const { active } = await gateway.status(link.person_id);
    return { linked: true, status: active ? "active" : "inactive" };
  } catch {
    return { linked: Boolean(link?.person_id), status: "unavailable" };
  }
}

async function verifiedLink() {
  const { userId } = await getWebsiteSession();
  const link = await readLink(getLinkTable(), userId);
  if (!link?.person_id) return null;
  const gateway = getMistyGateway();
  if (link.issuer !== gateway.issuer) throw mistyUnavailable();
  return { userId, personId: link.person_id, gateway };
}

// Misty stores analytics and collection roles together. Only the CMS
// entry point returns the full role list to its callers.
async function readActiveMistyRoles() {
  try {
    const link = await verifiedLink();
    if (!link) return null;
    const { active, roles } = await link.gateway.cmsAccess(link.personId);
    return active ? { userId: link.userId, roles } : null;
  } catch {
    return null;
  }
}

/** Only an enabled Payload deployment may use the collection grants. */
export async function getMistyCmsAccess() {
  if (!(await evaluateFlag("CMS-Access"))) return null;
  return readActiveMistyRoles();
}

/** Analytics is available independently of the Payload rollout. */
export async function getMistyAnalyticsAccess() {
  const access = await readActiveMistyRoles();
  return access?.roles.includes("analytics") ? { userId: access.userId } : null;
}

/** Keep failed verification distinct from a verified member with no department grants. */
export async function getMistyRecruitmentStatus() {
  try {
    if (!(await evaluateFlag("MISTMatch"))) return { status: "disabled" } as const;
    const link = await verifiedLink();
    if (!link) return { status: "unlinked" } as const;
    const { active, department_ids: departmentIds } = await link.gateway.recruitmentAccess(link.personId);
    if (!active) return { status: "inactive" } as const;
    if (!departmentIds.length) return { status: "denied" } as const;
    return {
      status: "granted" as const,
      grants: { userId: link.userId, departmentIds },
    };
  } catch (error) {
    if (error instanceof MistyLinkError && error.status === 401)
      return { status: "signed-out" } as const;
    return { status: "unavailable" } as const;
  }
}

export async function getMistyRecruitmentAccess() {
  const result = await getMistyRecruitmentStatus();
  return result.status === "granted" ? result.grants : null;
}

export async function startMistyLink(email: string, request: Request) {
  const { userId, sessionId } = await getChallengeSession();
  const gateway = getMistyGateway();
  const ip = getMistyClientIp(request);
  const table = getLinkTable();
  const { error } = await table.upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
  if (error) throw mistyUnavailable();

  const link = await readLink(table, userId);
  if (!link) throw mistyUnavailable();
  if (link.person_id) throw new MistyLinkError(409, "Unlink your current Misty account before linking another.");

  // Check the environment before triggering email delivery.
  await gateway.verifyIssuer();
  const startedAt = Date.now();
  const { challenge_id, expires_in } = await gateway.start(email, ip);
  await updateLink(table, link, {
    challenge_id,
    challenge_session_id: sessionId,
    challenge_expires_at: new Date(startedAt + expires_in * 1000).toISOString(),
    // A 202 can represent a throttled resend. Keep earlier codes usable.
    previous_challenges: pendingChallenges(link, Date.now()).filter(({ id }) => id !== challenge_id),
  });
  return { challengeId: challenge_id };
}

export async function confirmMistyLink(challengeId: string, code: string, request: Request): Promise<MistyMembership> {
  const { userId, sessionId } = await getChallengeSession();
  const table = getLinkTable();
  const link = await readLink(table, userId);
  if (!link || link.person_id || !pendingChallenges(link, Date.now()).some(
    (challenge) => challenge.id === challengeId && challenge.sessionId === sessionId,
  )) {
    throw invalidMistyChallenge();
  }

  const gateway = getMistyGateway();
  const person = await gateway.confirm(challengeId, code, getMistyClientIp(request));
  if (!(await gateway.status(person.person_id)).active) {
    throw new MistyLinkError(403, "This Misty account is currently inactive.");
  }

  await updateLink(table, link, {
    ...clearedChallenges,
    person_id: person.person_id,
    issuer: gateway.issuer,
    linked_at: new Date().toISOString(),
  });
  return { linked: true, status: "active" };
}

export async function unlinkMistyAccount() {
  const { userId } = await getWebsiteSession();
  const { error } = await getLinkTable().update({
    ...clearedChallenges,
    person_id: null,
    issuer: null,
    linked_at: null,
    revision: randomUUID(),
  }).eq("user_id", userId);
  if (error) throw mistyUnavailable();
}
