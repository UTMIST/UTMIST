import { requireAdmin } from "@/shared/lib/server";
import ApplicantProfileClient from "@/features/recruitment/components/ApplicantProfileClient";
import { fixtureReviewers } from "@/features/recruitment/pages/reviewer-access";

interface ApplicantProfilePageProps {
  searchParams?: Promise<{ reviewer?: string }>;
}

export default async function ApplicantProfilePage({
  searchParams,
}: ApplicantProfilePageProps) {
  const access = await requireAdmin("review");
  const { selected } = fixtureReviewers(
    access.departmentIds,
    (await searchParams)?.reviewer,
  );
  if (!selected) return <p>No sample applications for your departments.</p>;

  return <ApplicantProfileClient reviewerId={selected.id} />;
}
