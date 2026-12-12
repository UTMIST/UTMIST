import { z } from "zod";
import { CMS_ROLES } from "@/cms/access";
import type { MistyMembership } from "@/shared/lib";
import {
  confirmMistyLink,
  evaluateFlag,
  getMistyCmsAccess,
  getMistyMembership,
  isWebsiteOrigin,
  MistyLinkError,
  startMistyLink,
  unlinkMistyAccount,
} from "@/shared/lib/server";

const action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), email: z.string().trim().max(254).email().toLowerCase() }).strict(),
  z.object({ action: z.literal("confirm"), challengeId: z.string().uuid(), code: z.string().trim().regex(/^[0-9]{6}$/) }).strict(),
  z.object({ action: z.literal("unlink") }).strict(),
]);
function json(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function errorResponse(error: unknown) {
  if (error instanceof MistyLinkError) return json({ error: error.message }, error.status);
  return json({ error: "Misty verification is temporarily unavailable. Please try again later." }, 503);
}

async function includeWebsiteEditorAccess(membership: MistyMembership): Promise<MistyMembership> {
  if (membership.status !== "active" || !(await evaluateFlag("CMS-Access"))) return membership;
  const access = await getMistyCmsAccess();
  return CMS_ROLES.some((role) => access?.roles.includes(role))
    ? { ...membership, canEditWebsite: true }
    : membership;
}

export async function GET() {
  if (!(await evaluateFlag("MISTMatch"))) return json({ error: "Not Found" }, 404);
  try {
    return json(await includeWebsiteEditorAccess(await getMistyMembership()));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  if (!(await evaluateFlag("MISTMatch"))) return json({ error: "Not Found" }, 404);
  if (!isWebsiteOrigin(request)) {
    return json({ error: "This request must come from the website." }, 403);
  }
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return json({ error: "Invalid Misty verification request." }, 415);
  }
  const input = action.safeParse(await request.json().catch(() => null));
  if (!input.success) return json({ error: "Check your Misty email address or six-digit code and try again." }, 400);

  try {
    switch (input.data.action) {
      case "start":
        return json(await startMistyLink(input.data.email, request), 202);
      case "confirm":
        return json(await includeWebsiteEditorAccess(
          await confirmMistyLink(input.data.challengeId, input.data.code, request),
        ));
      case "unlink":
        await unlinkMistyAccount();
        return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    }
  } catch (error) {
    return errorResponse(error);
  }
}
