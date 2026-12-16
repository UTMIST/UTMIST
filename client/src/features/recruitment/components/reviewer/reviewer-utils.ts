import {
  createFixtureRecruitmentAdapter,
  type FixtureRecruitmentAdapter,
  recruitmentFixtureSeed,
} from "@/features/recruitment/adapters";
import {
  ALLOWED_STAGE_TRANSITIONS,
  ApplicationStage,
  RecruitmentAdapterError,
  PostingStatus,
  recruitmentId,
  RecruitmentErrorCode,
  type DepartmentSummary,
  type ReviewerId,
  type ReviewerProfile,
} from "@/features/recruitment/types";

import { candidatePreviewSeed, videoEditor } from "../candidate/video-editor-fixture";

export const DEFAULT_REVIEWER_PREVIEW_NOW = "2026-11-01T15:00:00.000Z";
export const DEFAULT_FIXTURE_REVIEWER_ID: ReviewerId =
  recruitmentFixtureSeed.reviewers[0].id;

export const APPLICATION_STAGE_LABELS: Readonly<
  Record<ApplicationStage, string>
> = {
  [ApplicationStage.Applied]: "Applied",
  [ApplicationStage.InReview]: "In review",
  [ApplicationStage.InterviewScheduled]: "Interview scheduled",
  [ApplicationStage.Interviewed]: "Interviewed",
  [ApplicationStage.Accepted]: "Accepted",
  [ApplicationStage.Rejected]: "Rejected",
  [ApplicationStage.Waitlisted]: "Waitlisted",
};

export const APPLICATION_STAGE_STYLES: Readonly<
  Record<ApplicationStage, string>
> = {
  [ApplicationStage.Applied]:
    "bg-slate-100 text-slate-800 ring-slate-200",
  [ApplicationStage.InReview]:
    "bg-blue-50 text-blue-800 ring-blue-200",
  [ApplicationStage.InterviewScheduled]:
    "bg-indigo-50 text-indigo-800 ring-indigo-200",
  [ApplicationStage.Interviewed]:
    "bg-violet-50 text-violet-800 ring-violet-200",
  [ApplicationStage.Accepted]:
    "bg-emerald-50 text-emerald-800 ring-emerald-200",
  [ApplicationStage.Rejected]:
    "bg-rose-50 text-rose-800 ring-rose-200",
  [ApplicationStage.Waitlisted]:
    "bg-amber-50 text-amber-800 ring-amber-200",
};

let sharedPreviewAdapter: FixtureRecruitmentAdapter | null = null;

const engineeringPosting = recruitmentFixtureSeed.postings[0];
const reviewerPostings = [
  ...candidatePreviewSeed.postings,
  {
    ...engineeringPosting,
    id: recruitmentId("posting", "infrastructure-developer"),
    applicationUrl: "https://example.org/apply/infrastructure-developer",
    title: "Infrastructure Developer",
    summary: "Support UTMIST infrastructure and developer tooling.",
    description: "Maintain the tooling and compute infrastructure that UTMIST teams use.",
    closesAt: "2026-11-24T05:00:00.000Z",
    questions: [],
  },
  {
    ...engineeringPosting,
    id: recruitmentId("posting", "web-developer"),
    applicationUrl: "https://example.org/apply/web-developer",
    title: "Web Developer",
    summary: "Build features for the UTMIST website.",
    description: "Improve the public website and its content workflows.",
    opensAt: "2026-08-15T04:00:00.000Z",
    closesAt: "2026-09-15T04:00:00.000Z",
    status: PostingStatus.Closed,
    questions: [],
  },
];

export const recruitmentReviewers: readonly ReviewerProfile[] = [
  ...recruitmentFixtureSeed.reviewers,
  {
    id: recruitmentId("user", "reviewer-content"),
    name: "Content reviewer",
    departmentIds: [videoEditor.department.id],
  },
];

/**
 * Shared in-memory fixture adapter for local browser previews so edits on
 * `/applicants/[profile]` remain visible when navigating back to `/applicants`.
 * Tests should pass an isolated `createFixtureRecruitmentAdapter()` via props.
 */
export function getDefaultReviewerFixtureAdapter(): FixtureRecruitmentAdapter {
  if (!sharedPreviewAdapter) {
    sharedPreviewAdapter = createFixtureRecruitmentAdapter({
      seed: { ...candidatePreviewSeed, postings: reviewerPostings, reviewers: recruitmentReviewers },
      now: () => new Date(DEFAULT_REVIEWER_PREVIEW_NOW),
    });
  }
  return sharedPreviewAdapter;
}

/**
 * `interview_scheduled` is owned by `bookInterview`, not `transitionApplication`.
 */
export function getReviewerStageActions(
  stage: ApplicationStage,
): readonly ApplicationStage[] {
  return ALLOWED_STAGE_TRANSITIONS[stage].filter(
    (nextStage) => nextStage !== ApplicationStage.InterviewScheduled,
  );
}

export function getReviewerDepartmentNames(
  reviewer: ReviewerProfile | undefined,
  departments: readonly DepartmentSummary[] = candidatePreviewSeed.departments,
): string[] {
  if (!reviewer) {
    return [];
  }
  const byId = new Map(departments.map((dept) => [dept.id, dept.name]));
  return reviewer.departmentIds.map((id) => byId.get(id) ?? id);
}

export interface DescribedReviewerError {
  message: string;
  field?: string;
  retryable: boolean;
  isAccessOrMissing: boolean;
}

export function describeReviewerError(error: unknown): DescribedReviewerError {
  if (error instanceof RecruitmentAdapterError) {
    const retryable = Boolean(error.details.retryable);
    switch (error.code) {
      case RecruitmentErrorCode.AuthenticationRequired:
        return {
          message: "Please sign in as an authorized reviewer to continue.",
          field: error.details.field,
          retryable: false,
          isAccessOrMissing: true,
        };
      case RecruitmentErrorCode.Forbidden:
        return {
          message:
            "This application is outside your department review scope.",
          field: error.details.field,
          retryable: false,
          isAccessOrMissing: true,
        };
      case RecruitmentErrorCode.NotFound:
        return {
          message: "Applicant record not found.",
          field: error.details.field,
          retryable: false,
          isAccessOrMissing: true,
        };
      case RecruitmentErrorCode.Conflict:
        return {
          message:
            error.message || "That stage transition is not allowed from the current stage.",
          field: error.details.field,
          retryable: false,
          isAccessOrMissing: false,
        };
      case RecruitmentErrorCode.Validation:
        return {
          message: error.message || "Please check your input and try again.",
          field: error.details.field,
          retryable: false,
          isAccessOrMissing: false,
        };
      default:
        return {
          message: error.message || "Unable to complete reviewer request.",
          field: error.details.field,
          retryable: retryable || error.code === RecruitmentErrorCode.Unknown,
          isAccessOrMissing: false,
        };
    }
  }

  if (error instanceof Error && error.message) {
    return {
      message: error.message,
      retryable: true,
      isAccessOrMissing: false,
    };
  }

  return {
    message: "Unable to complete reviewer request.",
    retryable: true,
    isAccessOrMissing: false,
  };
}

export function formatReviewerDateTime(
  isoDateTime: string,
  timeZone = "UTC",
): string {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) {
    return isoDateTime;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(date);
}
