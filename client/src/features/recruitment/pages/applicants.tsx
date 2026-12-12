import { notFound } from "next/navigation";
import { getMistyRecruitmentDepartments, requireAdmin } from "@/shared/lib/server";
import ApplicantsPageClient from "@/features/recruitment/components/ApplicantsPageClient";

// Applicant records are PII. This page is admin-only — see shared/lib/auth/guards.ts.
export default async function ApplicantsPage() {
  const admin = await requireAdmin();
  if (!(await getMistyRecruitmentDepartments(admin.id)).length) notFound();

  return <ApplicantsPageClient />;
}
