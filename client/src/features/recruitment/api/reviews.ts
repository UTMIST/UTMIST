import { z } from "zod";
import {
  getAdminUser,
  isRecruitmentPreviewEnabled,
  isWebsiteOrigin,
  readGrantedResume,
} from "@/shared/lib/server";
import { grantedApplications } from "@/features/recruitment/adapters/application-data";
import { checkDatabaseError } from "@/features/recruitment/adapters/candidate-posting-data";
import { APPLICATION_STAGE_LABELS } from "@/features/recruitment/components/reviewer/reviewer-utils";
import {
  readRecruitmentJson,
  recruitmentFailure,
  recruitmentJson,
} from "./responses";

type Context = { params: Promise<{ id: string }> };
const missing = () => recruitmentJson({ error: "Application not found." }, 404);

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

export function listReviews(request: Request) {
  return reviewRequest(request, async (departments) =>
    recruitmentJson(await grantedApplications(departments)),
  );
}

export function readReview(request: Request, context: Context) {
  return reviewRequest(request, async (departments) => {
    const { id } = await context.params;
    if (!z.string().uuid().safeParse(id).success) return missing();
    const [row] = await grantedApplications(departments, { applicationId: id });
    return row ? recruitmentJson(row) : missing();
  });
}

function download(body: BodyInit, filename: string, type: string) {
  return new Response(body, {
    headers: {
      "Content-Type": type,
      "Content-Disposition": 'attachment; filename="' + filename + '"',
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'",
      "Cache-Control": "private, no-store",
    },
  });
}

export function readResume(request: Request, context: Context) {
  return reviewRequest(request, async (departments) => {
    const { id } = await context.params;
    if (!z.string().uuid().safeParse(id).success) return missing();
    const { data, error } = await readGrantedResume(departments, id);
    checkDatabaseError(error);
    return data
      ? download(
          new Uint8Array(Buffer.from(data, "base64")),
          "resume.pdf",
          "application/pdf",
        )
      : missing();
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
