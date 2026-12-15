import { requireAdmin } from "@/shared/lib/server";
import ApplicantProfileClient from "@/features/recruitment/components/ApplicantProfileClient";
import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";
import type { ReviewerId } from "@/features/recruitment/types";

interface ApplicantProfilePageProps {
  searchParams?: Promise<{ reviewer?: string; fixture?: string }>;
}

// Applicant records are PII. This page is admin-only — see shared/lib/auth/guards.ts.
export default async function ApplicantProfilePage({
  searchParams,
}: ApplicantProfilePageProps) {
  await requireAdmin();

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const requestedReviewer = resolvedSearchParams?.reviewer;
  const matchedReviewer = recruitmentFixtureSeed.reviewers.find(
    (reviewer) => reviewer.id === requestedReviewer,
  );
  const reviewerId: ReviewerId | undefined = matchedReviewer?.id;

  return (
    <ApplicantProfileClient
      reviewerId={reviewerId}
      fixtureMode={
        process.env.NODE_ENV === "development" &&
        process.env.VERCEL_ENV !== "production" &&
        resolvedSearchParams?.fixture === "1"
      }
    />
  );
}
