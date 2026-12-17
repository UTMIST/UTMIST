"use client";

import { useUser } from "@/shared/lib/client";
import {
  recruitmentId,
  RecruitmentAdapterError,
  RecruitmentErrorCode,
  type PostingId,
  type RecruitmentAdapter,
} from "@/features/recruitment/types";
import ApplicantsPageClient from "../ApplicantsPageClient";
import ApplicantProfileClient from "../ApplicantProfileClient";

async function read(userId: string, path: string) {
  const response = await fetch("/api/recruitment/reviews" + path, {
    cache: "no-store",
    headers: { "X-Expected-User-Id": userId },
  });
  if (response.status === 404)
    throw new RecruitmentAdapterError(
      RecruitmentErrorCode.NotFound,
      "Application not found.",
    );
  if (!response.ok)
    throw new Error(
      "Couldn’t load applications. Check your access and try again.",
    );
  return response.json();
}

const reader: Pick<
  RecruitmentAdapter,
  "listReviewerApplications" | "getReviewerApplication"
> = {
  async listReviewerApplications({ reviewerId }) {
    return read(reviewerId, "");
  },
  async getReviewerApplication({ reviewerId, applicationId }) {
    return read(reviewerId, "/" + encodeURIComponent(applicationId));
  },
};

export function DatabaseReviews({
  userId,
  detail,
  initialPostingId,
}: {
  userId: string;
  detail?: boolean;
  initialPostingId?: PostingId;
}) {
  const { user, loading } = useUser();
  if (loading) return <p role="status">Checking access…</p>;
  if (user?.id !== userId)
    return <p role="alert">Account changed. Reload to check access.</p>;
  const reviewerId = recruitmentId("user", userId);
  return detail ? (
    <ApplicantProfileClient adapter={reader} reviewerId={reviewerId} />
  ) : (
    <ApplicantsPageClient
      adapter={reader}
      reviewerId={reviewerId}
      reviewers={[]}
      initialPostingId={initialPostingId}
    />
  );
}
