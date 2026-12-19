import { z } from "zod";
import {
  getAdminUser,
  isRecruitmentPreviewEnabled,
  isWebsiteOrigin,
  readGrantedApplicationId,
  readGrantedResume,
} from "@/shared/lib/server";
import { grantedApplications, grantedReviewPage } from "@/features/recruitment/adapters/application-data";
import { checkDatabaseError } from "@/features/recruitment/adapters/candidate-posting-data";
import { APPLICATION_STAGE_LABELS } from "@/features/recruitment/components/reviewer/reviewer-utils";
import { ApplicationStage } from "@/features/recruitment/types";
import { REVIEW_PAGE_SIZE } from "@/features/recruitment/types/review-queue";
import {
  readRecruitmentJson,
  recruitmentFailure,
  recruitmentJson,
} from "./responses";

type Context = { params: Promise<{ id: string }> };
const missing = () => recruitmentJson({ error: "Application not found." }, 404);

async function reviewApplicationId(departments: string[], id: string) {
  if (z.string().uuid().safeParse(id).success) return id;
  if (!/^review-[a-f0-9]{24}$/.test(id)) return null;
  const { data, error } = await readGrantedApplicationId(departments, id);
  checkDatabaseError(error);
  return data;
}

async function reviewRequest(
  request: Request,
  action: (departments: string[]) => Promise<Response>,
) {
  if (!(await isRecruitmentPreviewEnabled())) return missing();
  if (request.method === "POST" && !isWebsiteOrigin(request))
    return recruitmentJson({ error: "Forbidden." }, 403);
  try {
    const access = await getAdminUser("recruitment");
    const expected = request.headers.get("X-Expected-User-Id");
    if (
      !access?.departmentIds.length ||
      (expected !== null && expected !== access.id)
    )
      return recruitmentJson({ error: "Department access required." }, 403);
    return await action(access.departmentIds);
  } catch (error) {
    return recruitmentFailure(error);
  }
}

const queueQuery = z.object({
  departmentId: z.string().uuid().optional(),
  postingId: z.string().uuid().optional(),
  stage: z.nativeEnum(ApplicationStage).optional(),
  search: z.string().trim(),
  program: z.string().trim(),
  years: z.array(z.enum(["1", "2", "3", "4", "5+", "pey", "masters", "phd"])).max(8),
  hasResume: z.enum(["true", "false"]).transform((value) => value === "true"),
  page: z.coerce.number().int().min(1).max(2147483647),
  sort: z.enum(["oldest", "newest"]),
});

export function listReviews(request: Request) {
  return reviewRequest(request, async (departments) => {
    const params = new URL(request.url).searchParams;
    const query = queueQuery.safeParse({
      departmentId: params.get("department") ?? undefined,
      postingId: params.get("posting") ?? undefined,
      stage: params.get("stage") ?? undefined,
      search: params.get("search") ?? "",
      program: params.get("program") ?? "",
      years: params.getAll("year"),
      hasResume: params.get("hasResume") ?? "false",
      page: params.get("page") ?? 1,
      sort: params.get("sort") ?? "oldest",
    });
    if (!query.success) return recruitmentJson({ error: "Invalid review filters." }, 400);
    return recruitmentJson(await grantedReviewPage(departments, query.data));
  });
}

export function readReview(request: Request, context: Context) {
  return reviewRequest(request, async (departments) => {
    const applicationId = await reviewApplicationId(departments, (await context.params).id);
    if (!applicationId) return missing();
    const [row] = await grantedApplications(departments, { applicationId });
    return row ? recruitmentJson(row) : missing();
  });
}

function download(body: BodyInit, filename: string, type: string) {
  const asciiFilename = filename.normalize("NFKD").replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_");
  return new Response(body, {
    headers: {
      "Content-Type": type,
      "Content-Disposition": `attachment; filename="${asciiFilename}"; filename*=UTF-8''${encodeURIComponent(filename).replace(/['()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`)}`,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'",
      "Cache-Control": "private, no-store",
    },
  });
}

export function readResume(request: Request, context: Context) {
  return reviewRequest(request, async (departments) => {
    const id = await reviewApplicationId(departments, (await context.params).id);
    if (!id) return missing();
    const { data, error } = await readGrantedResume(departments, id);
    checkDatabaseError(error);
    if (!data) return missing();
    const [row] = await grantedApplications(departments, { applicationId: id });
    if (!row) return missing();
    const name = row.candidate.name.trim().replace(/[^\p{L}\p{M}\p{N}-]+/gu, "_").replace(/^_+|_+$/g, "");
    return download(
      new Uint8Array(Buffer.from(data, "base64")),
      name ? `${name}_resume.pdf` : "resume.pdf",
      "application/pdf",
    );
  });
}

function csvCell(value: string) {
  // Quoting handles separators. Prefix spreadsheet formulas separately.
  const safe =
    /^[\s\uFEFF]*[=+@\-＝＋－＠]/u.test(value) || /^[\t\r\n]/.test(value)
      ? "'" + value
      : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function exportReviews(request: Request) {
  return reviewRequest(request, async (departments) => {
    const selected = z
      .array(z.string().uuid())
      .min(1)
      .max(REVIEW_PAGE_SIZE)
      .safeParse(await readRecruitmentJson(request));
    if (!selected.success)
      return recruitmentJson({ error: "Select applications." }, 400);
    // IDs capture the visible filters and sort order. Only fresh grants and
    // the same SQL query as the list determine which rows may be exported.
    const exportIds = [...new Set(selected.data)];
    const rows = await grantedApplications(departments, { exportIds });
    const byId = new Map<string, (typeof rows)[number]>(
      rows.map((row) => [row.application.id, row]),
    );
    const lines = [
      [
        "Applicant",
        "Email",
        "Department",
        "Position",
        "Submitted (UTC)",
        "Resume",
        "Status",
        "Reviewer notes",
      ],
    ];
    for (const id of exportIds) {
      const row = byId.get(id);
      if (!row) continue;
      const { candidate, posting, application, internalNote } = row;
      lines.push([
        candidate.name,
        candidate.email,
        posting.department.name,
        posting.title,
        new Date(application.submittedAt).toISOString(),
        candidate.resumeUploadedAt ? "On file" : "No file",
        APPLICATION_STAGE_LABELS[application.stage],
        internalNote ?? "",
      ]);
    }
    return download(
      lines.map((line) => line.map(csvCell).join(",")).join("\r\n") + "\r\n",
      "applications.csv",
      "text/csv; charset=utf-8",
    );
  });
}
