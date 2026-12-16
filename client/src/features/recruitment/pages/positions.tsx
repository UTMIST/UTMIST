import { notFound } from "next/navigation";
import { getAdminUser, isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import { DatabasePositions } from "@/features/recruitment/components/reviewer/DatabasePositions";
import PositionsPageClient from "@/features/recruitment/components/reviewer/PositionsPageClient";
import { fixtureReviewers } from "@/features/recruitment/pages/reviewer-access";

interface PositionsPageProps {
  searchParams?: Promise<{ demo?: string; reviewer?: string | string[] }>;
}

export default async function PositionsPage({ searchParams }: PositionsPageProps = {}) {
  const params = await searchParams;
  if (params?.demo !== "1") {
    // Posting managers need not be reviewers. The staff endpoint separately
    // checks review access before returning any applicant counts.
    const access = await getAdminUser("managePostings") ?? await requireAdmin("review");
    if (!(await isRecruitmentPreviewEnabled())) notFound();
    return <DatabasePositions key={access.id} />;
  }

  // Never switch to synthetic positions because a live query failed.
  const access = await requireAdmin("review");
  if (!(await isRecruitmentPreviewEnabled())) notFound();

  const { reviewers, selected, scopeKey } = fixtureReviewers(
    access.departmentIds,
    params.reviewer,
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
