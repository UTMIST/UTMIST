import {
  RecruitmentAdapterError,
  RecruitmentErrorCode,
} from "@/features/recruitment/types";

export function recruitmentJson(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function recruitmentFailure(error: unknown) {
  if (error instanceof RecruitmentAdapterError) {
    const statuses: Record<RecruitmentErrorCode, number> = {
      authentication_required: 401,
      forbidden: 403,
      not_found: 404,
      validation: 400,
      conflict: 409,
      unavailable: 503,
      unknown: 500,
    };
    return recruitmentJson(
      { error: error.message, code: error.code },
      statuses[error.code],
    );
  }
  return recruitmentJson({ error: "Recruitment request failed." }, 500);
}

export async function readRecruitmentJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new RecruitmentAdapterError(
      RecruitmentErrorCode.Validation,
      "Expected a JSON request body.",
    );
  }
}
