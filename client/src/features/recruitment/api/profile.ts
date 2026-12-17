import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { createClient, isRecruitmentPreviewEnabled } from "@/shared/lib/server";
import { recruitmentId } from "@/features/recruitment/types";
import { createCandidatePostingAdapter } from "@/features/recruitment/adapters/candidate-posting-data";
import {
  readRecruitmentJson,
  recruitmentFailure,
  recruitmentJson,
} from "@/features/recruitment/api/responses";

async function ownProfile(request?: Request) {
  if (!(await isRecruitmentPreviewEnabled())) return recruitmentJson({ error: "Not found." }, 404);
  try {
    const db = await createClient();
    const {
      data: { user },
      error,
    } = await db.auth.getUser();
    if (isAuthRetryableFetchError(error) || (error?.status ?? 0) >= 500) {
      return recruitmentJson(
        { error: "Authentication is temporarily unavailable.", code: "unavailable" },
        503,
      );
    }
    if (error || !user)
      return recruitmentJson({ error: "Sign in to access your profile." }, 401);
    const adapter = createCandidatePostingAdapter(db);
    const id = recruitmentId("user", user.id);
    if (!request) return recruitmentJson(await adapter.getCandidate(id));
    // A draft may outlive the session that loaded it. Only the authenticated
    // user selects the row, even when the editor supplies this precondition.
    const expectedUser = request.headers.get("X-Expected-User-Id");
    if (expectedUser !== null && expectedUser !== id) {
      return recruitmentJson(
        { error: "Account changed. Reload your profile.", code: "conflict" },
        409,
      );
    }
    return recruitmentJson(
      await adapter.updateCandidate(id, await readRecruitmentJson(request)),
    );
  } catch (error) {
    return recruitmentFailure(error);
  }
}

export function GET() {
  return ownProfile();
}
export function PATCH(request: Request) {
  return ownProfile(request);
}
