"use client";

import { useCallback } from "react";
import type { ReviewQueuePage, ReviewQueueQuery } from "@/features/recruitment/types/review-queue";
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
import { ReviewerLoadingStatus } from "./ReviewerLoadingStatus";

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
  "getReviewerApplication"
> = {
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
  const loadPage = useCallback(async (query: ReviewQueueQuery): Promise<ReviewQueuePage> => {
    const params = new URLSearchParams({ page: String(query.page), sort: query.sort });
    if (query.departmentId) params.set("department", query.departmentId);
    if (query.postingId) params.set("posting", query.postingId);
    if (query.stage) params.set("stage", query.stage);
    if (query.search) params.set("search", query.search);
    if (query.program) params.set("program", query.program);
    if (query.hasResume) params.set("hasResume", "true");
    for (const year of query.years) params.append("year", year);
    return read(userId, "?" + params.toString());
  }, [userId]);
  if (loading) return <ReviewerLoadingStatus className="px-5 py-8 lg:col-start-2 lg:row-start-2 lg:px-9 xl:px-[68px]">Checking access…</ReviewerLoadingStatus>;
  if (user?.id !== userId)
    return <p role="alert">Account changed. Reload to check access.</p>;
  const reviewerId = recruitmentId("user", userId);
  return detail ? (
    <ApplicantProfileClient adapter={reader} reviewerId={reviewerId} />
  ) : (
    <ApplicantsPageClient
      loadPage={loadPage}
      reviewerId={reviewerId}
      reviewers={[]}
      initialPostingId={initialPostingId}
    />
  );
}
