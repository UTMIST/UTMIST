import "server-only";

import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Applicant, ApplicantSummary } from "@/features/recruitment/types/admin";

const summaryFields = "id,name,role,interview_status,application_status";
const summary = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  interview_status: z.string(),
  application_status: z.string(),
}).transform(({ interview_status, application_status, ...row }) => ({
  ...row,
  interviewStatus: interview_status,
  applicationStatus: application_status,
}));
const detail = z.object({
  email: z.string(),
  phone: z.string(),
  school: z.string(),
  major: z.string(),
  year: z.string(),
  notes: z.string(),
  questions: z.array(z.object({ question: z.string(), answer: z.string() })).catch([]),
  resume_object_key: z.string().nullable(),
});

export const applicationId = /^(?:[0-9]+|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;

export interface ApplicantFilters {
  name: string;
  role: string;
  applicationStatus: string;
  interviewStatus: string;
  page: number;
  limit: number;
}

export interface RecruitmentApplicants {
  list(departments: string[], filters: ApplicantFilters): Promise<{ applications: ApplicantSummary[]; total: number }>;
  get(departments: string[], id: string): Promise<{ applicant: Applicant; hasResume: boolean } | null>;
  saveNotes(departments: string[], id: string, notes: string): Promise<boolean>;
  downloadResume(departments: string[], id: string): Promise<ReadableStream | null>;
}

function searchPattern(value: string) {
  return `%${value.replace(/[\\%_]/g, "\\$&")}%`;
}

export function recruitmentApplicants(): RecruitmentApplicants {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_MISTY_SECRET_KEY;
  if (!url || !key) throw new Error("Recruitment database unavailable");
  const database = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(5000) }) },
  });
  const records = () => database.from("recruitment_staff_applications");

  return {
    async list(departments, { name, role, applicationStatus, interviewStatus, page, limit }) {
      if (departments.length === 0) return { applications: [], total: 0 };
      let query = records().select(summaryFields, { count: "exact" }).in("department_id", departments);
      if (name) query = query.ilike("name", searchPattern(name));
      if (role) query = query.ilike("role", searchPattern(role));
      if (applicationStatus === "Pending/Waitlisted") {
        query = query.in("application_status", ["Pending", "Waitlisted"]);
      } else if (applicationStatus && applicationStatus !== "All") {
        query = query.eq("application_status", applicationStatus);
      }
      if (interviewStatus && interviewStatus !== "All") query = query.eq("interview_status", interviewStatus);
      const offset = (page - 1) * limit;
      const { data, count, error } = await query.order("id").range(offset, offset + limit - 1);
      if (error) throw new Error("Recruitment database unavailable");
      return { applications: summary.array().parse(data), total: count ?? 0 };
    },

    async get(departments, id) {
      if (departments.length === 0 || !applicationId.test(id)) return null;
      const { data, error } = await records()
        .select(`${summaryFields},email,phone,school,major,year,notes,questions,resume_object_key`)
        .in("department_id", departments).eq("id", id).maybeSingle();
      if (error) throw new Error("Recruitment database unavailable");
      if (!data) return null;
      const { resume_object_key: key, ...fields } = detail.parse(data);
      return { applicant: { ...summary.parse(data), ...fields }, hasResume: Boolean(key) };
    },

    async saveNotes(departments, id, notes) {
      if (departments.length === 0 || !applicationId.test(id)) return false;
      const { data, error } = await database.rpc("recruitment_save_notes", {
        application_id: id,
        allowed_departments: departments,
        new_notes: notes,
      });
      if (error) throw new Error("Recruitment database unavailable");
      return data === true;
    },

    async downloadResume(departments, id) {
      if (departments.length === 0 || !applicationId.test(id)) return null;
      const { data, error } = await records().select("resume_object_key")
        .in("department_id", departments).eq("id", id).maybeSingle();
      if (error) throw new Error("Recruitment database unavailable");
      const key = data?.resume_object_key;
      // The trusted upload path links an immutable PDF object to its application.
      if (typeof key !== "string" || !key.startsWith(`${id}/`) ||
        !z.string().uuid().safeParse(key.slice(id.length + 1, -4)).success || !key.endsWith(".pdf")) {
        return null;
      }
      const download = await database.storage.from("recruitment-resumes").download(key).asStream();
      if (download.error?.status === 404 || download.error?.statusCode === "404") return null;
      if (download.error) throw new Error("Recruitment storage unavailable");
      return download.data;
    },
  };
}
