import {
  createClient,
  getAdminUser,
  createGrantedPosting,
  editGrantedPosting,
  listGrantedPositions,
  isWebsiteOrigin,
  isRecruitmentPreviewEnabled,
} from "@/shared/lib/server";
import { recruitmentId } from "@/features/recruitment/types";
import {
  createCandidatePostingAdapter,
  checkDatabaseError,
} from "@/features/recruitment/adapters/candidate-posting-data";
import {
  newPosting,
  postingPatch,
  postingIdSchema,
  postingKeySchema,
} from "@/features/recruitment/adapters/data-schema";
import {
  readRecruitmentJson,
  recruitmentFailure,
  recruitmentJson,
} from "@/features/recruitment/api/responses";

type Context = { params: Promise<{ id: string }> };

export async function listPostings(request: Request) {
  if (!(await isRecruitmentPreviewEnabled())) return recruitmentJson({ error: "Not found." }, 404);
  try {
    const key = new URL(request.url).searchParams.get("posting");
    const posting = key === null ? null : postingKeySchema.safeParse(key);
    if (posting && !posting.success) return recruitmentJson({ error: "Posting not found." }, 404);
    const adapter = createCandidatePostingAdapter(await createClient());
    if (posting?.success) {
      const value = posting.data;
      return recruitmentJson(await (value.includes("/")
        ? adapter.getPostingByPath(value)
        : adapter.getPosting(recruitmentId("posting", value))));
    }
    return recruitmentJson(await adapter.listOpenPostings());
  } catch (error) {
    return recruitmentFailure(error);
  }
}

export async function readPosting(_request: Request, context: Context) {
  if (!(await isRecruitmentPreviewEnabled())) return recruitmentJson({ error: "Not found." }, 404);
  try {
    const { id } = await context.params;
    if (!postingIdSchema.safeParse(id).success)
      return recruitmentJson({ error: "Posting not found." }, 404);
    const adapter = createCandidatePostingAdapter(await createClient());
    return recruitmentJson(
      await adapter.getPosting(recruitmentId("posting", id)),
    );
  } catch (error) {
    return recruitmentFailure(error);
  }
}

function accountChanged(request: Request, userId: string) {
  const expected = request.headers.get("X-Expected-User-Id");
  return expected !== null && expected !== userId;
}

export async function editPosting(request: Request, context: Context) {
  if (!(await isRecruitmentPreviewEnabled())) return recruitmentJson({ error: "Not found." }, 404);
  try {
    const access = await getAdminUser("recruitment");
    if (!access || accountChanged(request, access.id))
      return recruitmentJson(
        { error: "Department access required." },
        403,
      );
    const { id } = await context.params;
    if (!postingIdSchema.safeParse(id).success)
      return recruitmentJson({ error: "Posting not found." }, 404);
    const result = postingPatch.safeParse(await readRecruitmentJson(request));
    if (!result.success)
      return recruitmentJson(
        {
          error: "Invalid posting.",
          fields: result.error.flatten().fieldErrors,
        },
        400,
      );
    const patch = result.data;
    if (
      patch.departmentId &&
      !access.departmentIds.includes(patch.departmentId.toLowerCase())
    )
      return recruitmentJson({ error: "Forbidden" }, 403);
    const { data, error } = await editGrantedPosting(id, access.departmentIds, {
      job_title: patch.title,
      department_id: patch.departmentId,
      summary: patch.summary,
      description: patch.description,
      questions: patch.questions,
      status: patch.status,
      opens_at: patch.opensAt,
      closes_at: patch.closesAt,
      application_url: patch.applicationUrl,
      resume_required: patch.resumeRequired,
    });
    checkDatabaseError(error);
    if (!data) return recruitmentJson({ error: "Posting not found." }, 404);
    return recruitmentJson(data);
  } catch (error) {
    return recruitmentFailure(error);
  }
}

export async function createPosting(request: Request) {
  if (!(await isRecruitmentPreviewEnabled())) return recruitmentJson({ error: "Not found." }, 404);
  if (!isWebsiteOrigin(request)) return recruitmentJson({ error: "Forbidden" }, 403);
  try {
    const access = await getAdminUser("recruitment");
    if (!access || accountChanged(request, access.id))
      return recruitmentJson({ error: "Department access required." }, 403);
    const result = newPosting.safeParse(await readRecruitmentJson(request));
    if (!result.success) return recruitmentJson({ error: "Invalid posting fields." }, 400);
    if (!access.departmentIds.includes(result.data.departmentId.toLowerCase()))
      return recruitmentJson({ error: "Forbidden" }, 403);

    const { data, error } = await createGrantedPosting(access.departmentIds, result.data);
    checkDatabaseError(error);
    if (!data) return recruitmentJson({ error: "Forbidden" }, 403);
    return recruitmentJson(data, 201);
  } catch (error) {
    return recruitmentFailure(error);
  }
}

export async function listPositions(request: Request) {
  if (!(await isRecruitmentPreviewEnabled())) return recruitmentJson({ error: "Not found." }, 404);
  try {
    const access = await getAdminUser("recruitment");
    if (!access || accountChanged(request, access.id))
      return recruitmentJson({ error: "Department access required." }, 403);

    const { data, error } = await listGrantedPositions(access.departmentIds);
    checkDatabaseError(error);
    if (!data) return recruitmentJson({ error: "Positions unavailable." }, 503);
    return recruitmentJson(data);
  } catch (error) {
    return recruitmentFailure(error);
  }
}
