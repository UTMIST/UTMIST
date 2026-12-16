import { PROFILE_COLUMNS, type UserProfile } from "@/shared/lib/auth/types";
import {
  getMistyCmsAccess,
  getMistyRecruitmentAccess,
  getMistyRecruitmentStatus,
} from "./misty-membership";
import { redirect } from "next/navigation";
import { createClient } from "@/shared/lib/supabase/server";

/**
 * Server-side access guards.
 *
 * Any surface that exposes applicant data (names, emails, phone numbers,
 * addresses, resumes, essay answers) must sit behind `requireAdmin` in a
 * server component, or `getAdminUser` in a route handler. Middleware alone
 * is not sufficient — it only distinguishes signed-in from signed-out.
 */

async function loadProfile(): Promise<UserProfile | null> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user || user.is_anonymous) return null;

  const { data: profile, error } = await supabase
    .from("user")
    .select(PROFILE_COLUMNS)
    .eq("id", user.id)
    .single();

  if (error || !profile || profile.id !== user.id) return null;

  return profile as UserProfile;
}

/** The signed-in user's profile row, or null. For route handlers. */
export async function getCurrentUser(): Promise<UserProfile | null> {
  return loadProfile();
}

type StaffPermission = "review" | "managePostings" | "analytics";
type StaffAccess = { id: string; calendly?: string; departmentIds: string[] };

/** Every caller must name a permission. No grant implies another. */
export async function getAdminUser(
  permission: StaffPermission,
): Promise<StaffAccess | null> {
  const profile = await loadProfile();
  if (!profile) return null;
  const { id, calendly } = profile;
  if (permission === "analytics") {
    const access = await getMistyCmsAccess();
    return access?.userId === id && access.roles.includes("analytics")
      ? { id, calendly, departmentIds: [] }
      : null;
  }
  const grants = await getMistyRecruitmentAccess();
  if (!grants || grants.userId !== id) return null;
  const departmentIds = grants[permission];
  return departmentIds?.length ? { id, calendly, departmentIds } : null;
}

/** Positions accepts either grant. The API checks each permission again before returning data. */
export async function getPositionsAccess() {
  const result = await getMistyRecruitmentStatus();
  if (result.status !== "granted") return result;
  const profile = await loadProfile();
  if (profile?.id !== result.grants.userId) return { status: "profile" } as const;
  return { status: "granted", userId: profile.id } as const;
}

/** The signed-in user's profile row, redirecting to /auth if absent. For server components. */
export async function requireUser(): Promise<UserProfile> {
  const profile = await loadProfile();
  if (!profile) redirect("/auth");
  return profile;
}

export async function requireAdmin(
  permission: StaffPermission,
): Promise<StaffAccess> {
  const access = await getAdminUser(permission);
  if (!access) redirect("/auth");
  return access;
}
