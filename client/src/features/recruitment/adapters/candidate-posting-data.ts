import type { PostgrestError } from "@supabase/supabase-js";
import type { createClient } from "@/shared/lib/server";
import {
  RecruitmentAdapterError,
  RecruitmentErrorCode,
  userProfileToCandidate,
  type CandidateEducation,
  type CandidateLocation,
  type Posting,
  type RecruitmentAdapter,
} from "@/features/recruitment/types";
import { candidatePatch } from "@/features/recruitment/adapters/data-schema";

type Database = Awaited<ReturnType<typeof createClient>>;
type CandidatePostingAdapter = Pick<
  RecruitmentAdapter,
  "getCandidate" | "updateCandidate" | "getPosting" | "listOpenPostings"
> & { getPostingByPath: (path: string) => Promise<Posting> };

type ProfileRow = {
  id: string;
  email: string | null;
  name: string | null;
  first_name: string | null;
  last_name: string | null;
  year: string | null;
  resume_upload: string | null;
  phone: string | null;
  location: CandidateLocation | null;
  education: CandidateEducation | null;
};

const profileColumns =
  "id,email,name,first_name,last_name,year,resume_upload,phone,location,education";

export function checkDatabaseError(error: PostgrestError | null) {
  if (!error) return;
  if (error.code === "PT409") {
    throw new RecruitmentAdapterError(
      RecruitmentErrorCode.Conflict,
      "Cannot change the department or questions after applications arrive.",
    );
  }
  if (error.code === "42501") {
    throw new RecruitmentAdapterError(
      RecruitmentErrorCode.Forbidden,
      "Access denied.",
    );
  }
  if (["23503", "23514", "22007", "22008", "22P02"].includes(error.code)) {
    throw new RecruitmentAdapterError(
      RecruitmentErrorCode.Validation,
      "Invalid recruitment data.",
    );
  }
  throw new RecruitmentAdapterError(
    RecruitmentErrorCode.Unavailable,
    "Recruitment data is unavailable.",
    { retryable: true },
  );
}

function requireRow<T>(row: T | null): T {
  if (!row)
    throw new RecruitmentAdapterError(
      RecruitmentErrorCode.NotFound,
      "Record not found.",
    );
  return row;
}

function candidate(row: ProfileRow | null) {
  const profile = requireRow(row);
  const candidate = userProfileToCandidate(
    {
      id: profile.id,
      email: profile.email ?? "",
      name: profile.name ?? "",
      year: profile.year ?? undefined,
      resume_upload: profile.resume_upload ?? undefined,
    },
    {
      phone: profile.phone ?? undefined,
      location: profile.location ?? undefined,
      education: profile.education ?? undefined,
    },
  );
  // Account settings can still edit the display name independently.
  if (profile.first_name && typeof profile.last_name === "string" &&
      candidate.name === `${profile.first_name} ${profile.last_name}`.trimEnd()) {
    return { ...candidate, firstName: profile.first_name, lastName: profile.last_name };
  }
  return candidate;
}

/** Use the caller's cookie-scoped client. Postgres enforces profile ownership. */
export function createCandidatePostingAdapter(db: Database) {
  async function readOpenPosting(column: "id" | "applicationPath", value: string) {
    const { data, error } = await db
      .from("open_recruitment_postings_with_resume_requirement")
      .select("*")
      .eq(column, value)
      .maybeSingle<Posting>();
    checkDatabaseError(error);
    return requireRow(data);
  }

  return {
    async getCandidate(id) {
      const { data, error } = await db
        .from("user")
        .select(profileColumns)
        .eq("id", id)
        .maybeSingle<ProfileRow>();
      checkDatabaseError(error);
      return candidate(data);
    },
    async updateCandidate(id, update: unknown) {
      const patch = candidatePatch.safeParse(update);
      if (!patch.success) {
        throw new RecruitmentAdapterError(
          RecruitmentErrorCode.Validation,
          "Invalid profile fields.",
        );
      }
      const { firstName, lastName, ...fields } = patch.data;
      const names = fields.name !== undefined
        ? { first_name: firstName ?? null, last_name: lastName ?? null }
        : {};
      const { data, error } = await db
        .from("user")
        .update({ ...fields, ...names, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select(profileColumns)
        .maybeSingle<ProfileRow>();
      checkDatabaseError(error);
      return candidate(data);
    },
    async listOpenPostings() {
      const { data, error } = await db
        .from("open_recruitment_postings_with_resume_requirement")
        .select("*")
        .order("closesAt")
        .order("id")
        .returns<Posting[]>();
      checkDatabaseError(error);
      return data ?? [];
    },
    getPosting: (id) => readOpenPosting("id", id),
    getPostingByPath: (path) => readOpenPosting("applicationPath", path),
  } satisfies CandidatePostingAdapter;
}
