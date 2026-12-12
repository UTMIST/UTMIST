import { z } from "zod";
import { getAdminUser, getMistyRecruitmentDepartments, isWebsiteOrigin } from "@/shared/lib/server";
import { recruitmentApplicants } from "@/features/recruitment/server/applicants";

const noStore = { "Cache-Control": "private, no-store" };
const notesUpdate = z.object({ notes: z.string().max(10000) }).strict();
type ApplicationContext = { params: Promise<{ profile: string }> };

function error(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: noStore });
}

async function getDepartments() {
  const admin = await getAdminUser();
  return admin ? getMistyRecruitmentDepartments(admin.id) : [];
}

function positiveInt(value: string | null, fallback: number, maximum: number) {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : fallback;
}

export async function GET(request: Request) {
  const departments = await getDepartments();
  if (!departments.length) return error("Forbidden", 403);

  const { searchParams } = new URL(request.url);
  const page = positiveInt(searchParams.get("page"), 1, 1_000_000);
  const limit = positiveInt(searchParams.get("limit"), 20, 100);
  try {
    const { applications, total } = await recruitmentApplicants().list(departments, {
      name: searchParams.get("name")?.slice(0, 100) ?? "",
      role: searchParams.get("role")?.slice(0, 100) ?? "",
      applicationStatus: searchParams.get("applicationStatus")?.slice(0, 64) ?? "",
      interviewStatus: searchParams.get("interviewStatus")?.slice(0, 64) ?? "",
      page,
      limit,
    });
    return Response.json({ applications, total, page, totalPages: Math.ceil(total / limit) }, { headers: noStore });
  } catch {
    return error("Recruitment data unavailable", 503);
  }
}

export async function PATCH(request: Request, { params }: ApplicationContext) {
  const departments = await getDepartments();
  if (!departments.length || !isWebsiteOrigin(request)) return error("Forbidden", 403);

  const update = notesUpdate.safeParse(await request.json().catch(() => null));
  if (!update.success) return error("Invalid review update", 400);
  const { profile } = await params;
  try {
    const saved = await recruitmentApplicants().saveNotes(departments, profile, update.data.notes);
    return saved ? new Response(null, { status: 204, headers: noStore }) : error("Application not found", 404);
  } catch {
    return error("Recruitment data unavailable", 503);
  }
}

export async function GET_RESUME(_request: Request, { params }: ApplicationContext) {
  const departments = await getDepartments();
  if (!departments.length) return error("Forbidden", 403);

  const { profile } = await params;
  try {
    const resume = await recruitmentApplicants().downloadResume(departments, profile);
    if (!resume) return error("Attachment not found", 404);
    return new Response(resume, {
      headers: {
        ...noStore,
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="resume.pdf"',
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return error("Recruitment storage unavailable", 503);
  }
}
