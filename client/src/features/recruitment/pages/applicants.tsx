import { requireAdmin } from "@/shared/lib/server";
import ApplicantsPageClient from "@/features/recruitment/components/ApplicantsPageClient";
import { fixtureReviewers } from "@/features/recruitment/pages/reviewer-access";

interface ApplicantsPageProps {
  searchParams?: Promise<{ reviewer?: string | string[] }>;
}

export default async function ApplicantsPage({
  searchParams,
}: ApplicantsPageProps = {}) {
  const access = await requireAdmin("review");
  const { reviewers, selected } = fixtureReviewers(
    access.departmentIds,
    (await searchParams)?.reviewer,
  );
  if (!selected) return <p>No sample applications for your departments.</p>;

  return (
    <ApplicantsPageClient
      reviewers={reviewers}
      initialReviewerId={selected.id}
    />
  );
}
