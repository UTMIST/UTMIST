import { notFound } from "next/navigation";
import { isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import ApplicantsPageClient from "@/features/recruitment/components/ApplicantsPageClient";
import { recruitmentReviewers } from "@/features/recruitment/components/reviewer/reviewer-utils";
import { recruitmentId, type ReviewerId } from "@/features/recruitment/types";

interface ApplicantsPageProps {
  searchParams?: Promise<{ reviewer?: string | string[]; posting?: string | string[] }>;
}

// Applicant records are PII. This page is admin-only — see shared/lib/auth/guards.ts.
export default async function ApplicantsPage({
  searchParams,
}: ApplicantsPageProps = {}) {
  await requireAdmin();
  if (!(await isRecruitmentPreviewEnabled())) notFound();

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawReviewer = resolvedSearchParams?.reviewer;
  const requestedReviewer = Array.isArray(rawReviewer)
    ? rawReviewer[0]
    : rawReviewer;
  const matchedReviewer = recruitmentReviewers.find(
    (reviewer) => reviewer.id === requestedReviewer,
  );
  const posting = resolvedSearchParams?.posting;
  const initialPostingId = typeof posting === "string" && posting.trim()
    ? recruitmentId("posting", posting)
    : undefined;
  const initialReviewerId: ReviewerId | undefined = matchedReviewer?.id;

  return (
    <ApplicantsPageClient
      initialReviewerId={initialReviewerId}
      initialPostingId={initialPostingId}
      showReviewerSwitcher
    />
  );
}
