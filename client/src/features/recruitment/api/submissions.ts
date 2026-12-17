import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { PDFDocument } from "pdf-lib";
import {
  applicationReceipt,
  createClient,
  isRecruitmentPreviewEnabled,
  isWebsiteOrigin,
} from "@/shared/lib/server";
import { validateName, validatePhoneNumber } from "@/shared/lib";
import { recruitmentId } from "@/features/recruitment/types";
import { postingIdSchema } from "@/features/recruitment/adapters/data-schema";
import {
  submission,
  submitApplication,
} from "@/features/recruitment/adapters/application-data";
import { checkDatabaseError } from "@/features/recruitment/adapters/candidate-posting-data";
import { recruitmentFailure, recruitmentJson } from "./responses";

async function candidateRequest(
  request: Request,
  action: (id: string) => Promise<Response>,
) {
  if (!(await isRecruitmentPreviewEnabled()))
    return recruitmentJson({ error: "Not found." }, 404);
  if (request.method === "POST" && !isWebsiteOrigin(request))
    return recruitmentJson({ error: "Forbidden." }, 403);
  try {
    const db = await createClient();
    const {
      data: { user },
      error,
    } = await db.auth.getUser();
    if (isAuthRetryableFetchError(error) || (error?.status ?? 0) >= 500)
      return recruitmentJson(
        { error: "Sign-in temporarily unavailable." },
        503,
      );
    if (error || !user || user.is_anonymous)
      return recruitmentJson({ error: "Sign in to apply." }, 401);
    if (request.headers.get("X-Expected-User-Id") !== user.id)
      return recruitmentJson(
        { error: "Account changed. Refresh to continue." },
        409,
      );
    return await action(user.id);
  } catch (error) {
    return recruitmentFailure(error);
  }
}

export function receipt(request: Request) {
  return candidateRequest(request, async (id) => {
    const posting = postingIdSchema.safeParse(
      new URL(request.url).searchParams.get("posting"),
    );
    if (!posting.success)
      return recruitmentJson({ error: "Invalid posting." }, 400);
    const { data, error } = await applicationReceipt(id, posting.data);
    checkDatabaseError(error);
    return recruitmentJson(data);
  });
}

const maxPdf = 2 * 1024 * 1024;

async function resumePdf(file: FormDataEntryValue) {
  if (
    typeof file === "string" ||
    file.type !== "application/pdf" ||
    !/\.pdf$/i.test(file.name) ||
    file.size > maxPdf
  )
    return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  if (
    !/^%PDF-\d\.\d/.test(bytes.subarray(0, 8).toString("latin1")) ||
    !/%%EOF\s*$/.test(bytes.subarray(-1024).toString("latin1"))
  )
    return null;
  try {
    const document = await PDFDocument.load(bytes, {
      throwOnInvalidObject: true,
      updateMetadata: false,
    });
    return document.getPageCount() > 0 ? bytes.toString("base64") : null;
  } catch {
    return null;
  }
}

export function submit(request: Request) {
  return candidateRequest(request, async (id) => {
    if (Number(request.headers.get("content-length")) > maxPdf + 1024 * 1024)
      return recruitmentJson({ error: "Application too large." }, 413);
    const form = await request.formData().catch(() => null);
    if (
      !form ||
      form.getAll("application").length !== 1 ||
      form.getAll("resume").length > 1
    )
      return recruitmentJson({ error: "Invalid application form." }, 400);
    let body: unknown;
    try {
      body = JSON.parse(String(form.get("application")));
    } catch {
      return recruitmentJson({ error: "Invalid application." }, 400);
    }
    const parsed = submission.safeParse(body);
    if (!parsed.success)
      return recruitmentJson(
        { error: "Check your profile and responses." },
        400,
      );
    const { profile, posting, answers } = parsed.data;
    if (
      validateName(profile.name) ||
      (profile.phone && !validatePhoneNumber(profile.phone, "Canada/USA")) ||
      !profile.education.school.trim() ||
      !profile.education.fieldOfStudy.trim()
    )
      return recruitmentJson(
        { error: "Complete your profile before applying." },
        400,
      );
    if (profile.id !== id)
      return recruitmentJson({ error: "Account changed." }, 409);
    const file = form.get("resume");
    const pdf = file === null ? null : await resumePdf(file);
    if (file !== null && !pdf)
      return recruitmentJson({ error: "Choose a readable, unencrypted PDF résumé up to 2 MB." }, 400);
    const result = await submitApplication(
      {
        candidateId: recruitmentId("user", id),
        postingId: recruitmentId("posting", posting.id),
        answers: answers.map((a) => ({
          ...a,
          questionId: recruitmentId("question", a.questionId),
        })),
      },
      parsed.data,
      pdf,
    );
    return recruitmentJson(result, result.created ? 201 : 200);
  });
}
