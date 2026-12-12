import { notFound } from "next/navigation";
import { getMistyRecruitmentDepartments, requireAdmin } from "@/shared/lib/server";
import ApplicantProfileClient from "@/features/recruitment/components/ApplicantProfileClient";
import { recruitmentApplicants } from "@/features/recruitment/server/applicants";

// Applicant records are PII. This page is admin-only — see shared/lib/auth/guards.ts.
export default async function ApplicantProfilePage({ params }: { params: Promise<{ profile: string }> }) {
  const admin = await requireAdmin();
  const departments = await getMistyRecruitmentDepartments(admin.id);
  if (!departments.length) notFound();
  const { profile } = await params;
  const result = await recruitmentApplicants().get(departments, profile);
  if (!result) notFound();

  return <ApplicantProfileClient {...result} />;
}
