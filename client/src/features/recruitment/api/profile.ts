import { createClient } from "@/shared/lib/server";
import { recruitmentId } from "@/features/recruitment/types";
import { createCandidatePostingAdapter } from "@/features/recruitment/adapters/candidate-posting-data";
import {
  readRecruitmentJson,
  recruitmentFailure,
  recruitmentJson,
} from "@/features/recruitment/api/responses";

async function ownProfile(request?: Request) {
  try {
    const db = await createClient();
    const {
      data: { user },
    } = await db.auth.getUser();
    if (!user)
      return recruitmentJson({ error: "Sign in to access your profile." }, 401);
    const adapter = createCandidatePostingAdapter(db);
    const id = recruitmentId("user", user.id);
    if (!request) return recruitmentJson(await adapter.getCandidate(id));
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
