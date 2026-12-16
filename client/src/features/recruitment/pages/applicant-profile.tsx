import { notFound } from "next/navigation";
import { isRecruitmentPreviewEnabled, requireAdmin } from "@/shared/lib/server";
import ApplicantProfileClient from "@/features/recruitment/components/ApplicantProfileClient";
import { recruitmentReviewers } from "@/features/recruitment/components/reviewer/reviewer-utils";
import type { ReviewerId } from "@/features/recruitment/types";

interface ApplicantProfilePageProps {
  searchParams?: Promise<{ reviewer?: string }>;
}

// Applicant records are PII. This page is admin-only — see shared/lib/auth/guards.ts.
export default async function ApplicantProfilePage({
  searchParams,
}: ApplicantProfilePageProps) {
  await requireAdmin();
  if (!(await isRecruitmentPreviewEnabled())) notFound();

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const requestedReviewer = resolvedSearchParams?.reviewer;
  const matchedReviewer = recruitmentReviewers.find(
    (reviewer) => reviewer.id === requestedReviewer,
  );
  const reviewerId: ReviewerId | undefined = matchedReviewer?.id;

  return <ApplicantProfileClient reviewerId={reviewerId} />;
}
