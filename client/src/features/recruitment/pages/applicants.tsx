import { notFound } from "next/navigation";
import { isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import ApplicantsPageClient from "@/features/recruitment/components/ApplicantsPageClient";
import { fixtureReviewers } from "@/features/recruitment/pages/reviewer-access";
import { recruitmentId } from "@/features/recruitment/types";

interface ApplicantsPageProps {
  searchParams?: Promise<{ reviewer?: string | string[]; posting?: string | string[] }>;
}

export default async function ApplicantsPage({
  searchParams,
}: ApplicantsPageProps = {}) {
  const access = await requireAdmin("recruitment");
  if (!(await isRecruitmentPreviewEnabled())) notFound();

  const params = await searchParams;
  const { reviewers, selected, scopeKey } = fixtureReviewers(
    access.departmentIds,
    params?.reviewer,
  );
  if (!selected) return <p>No sample applications for your departments.</p>;

  const posting = params?.posting;
  const initialPostingId = typeof posting === "string" && posting.trim()
    ? recruitmentId("posting", posting)
    : undefined;

  return (
    <ApplicantsPageClient
      key={JSON.stringify([scopeKey, initialPostingId])}
      reviewers={reviewers}
      initialReviewerId={selected.id}
      initialPostingId={initialPostingId}
      showReviewerSwitcher
    />
  );
}
