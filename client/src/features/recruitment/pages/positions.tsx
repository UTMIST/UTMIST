import { notFound } from "next/navigation";
import { getAdminUser, isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import PositionsPageClient from "@/features/recruitment/components/reviewer/PositionsPageClient";
import { fixtureReviewers } from "@/features/recruitment/pages/reviewer-access";

interface PositionsPageProps {
  searchParams?: Promise<{ reviewer?: string | string[] }>;
}

export default async function PositionsPage({ searchParams }: PositionsPageProps = {}) {
  // Positions includes applicant counts, even for reviewers without edit access.
  const access = await requireAdmin("review");
  if (!(await isRecruitmentPreviewEnabled())) notFound();

  const { reviewers, selected, scopeKey } = fixtureReviewers(
    access.departmentIds,
    (await searchParams)?.reviewer,
  );
  if (!selected) return <p>No sample positions for your departments.</p>;

  const manager = await getAdminUser("managePostings");
  const editableDepartmentIds = manager?.id === access.id
    ? reviewers.flatMap(({ departmentIds }) =>
        departmentIds.filter((id) => manager.departmentIds.includes(id)),
      )
    : [];

  return (
    <PositionsPageClient
      key={`${scopeKey}/${editableDepartmentIds.join("/")}`}
      reviewers={reviewers}
      initialReviewerId={selected.id}
      editableDepartmentIds={editableDepartmentIds}
    />
  );
}
