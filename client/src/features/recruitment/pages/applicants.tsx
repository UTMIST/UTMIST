import { requireAdmin } from "@/shared/lib/server";
import ApplicantsPageClient from "@/features/recruitment/components/ApplicantsPageClient";
import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";
import type { ReviewerId } from "@/features/recruitment/types";

interface ApplicantsPageProps {
  searchParams?: Promise<{ reviewer?: string | string[]; fixture?: string }>;
}

// Applicant records are PII. This page is admin-only — see shared/lib/auth/guards.ts.
export default async function ApplicantsPage({
  searchParams,
}: ApplicantsPageProps = {}) {
  await requireAdmin();

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawReviewer = resolvedSearchParams?.reviewer;
  const requestedReviewer = Array.isArray(rawReviewer)
    ? rawReviewer[0]
    : rawReviewer;
  const matchedReviewer = recruitmentFixtureSeed.reviewers.find(
    (reviewer) => reviewer.id === requestedReviewer,
  );
  const initialReviewerId: ReviewerId | undefined = matchedReviewer?.id;

  return (
    <ApplicantsPageClient
      initialReviewerId={initialReviewerId}
      showReviewerSwitcher={
        process.env.NODE_ENV === "development" &&
        process.env.VERCEL_ENV !== "production" &&
        resolvedSearchParams?.fixture === "1"
      }
    />
  );
}
