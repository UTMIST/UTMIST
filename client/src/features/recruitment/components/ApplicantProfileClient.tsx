"use client";

import React, { useEffect, useMemo, useState } from "react";
import { PillButton, PillLink } from "@/shared/ui";
import {
  recruitmentTheme,
  recruitmentTypography,
} from "@/features/recruitment/components/recruitment-theme";
import { useParams } from "next/navigation";
import {
  ApplicationStage,
  recruitmentId,
  type ApplicationId,
  type RecruitmentAdapter,
  type ReviewerApplicationView,
  type ReviewerId,
} from "@/features/recruitment/types";
import { ReviewerDetailPanel } from "@/features/recruitment/components/reviewer/ReviewerDetailPanel";
import {
  DEFAULT_FIXTURE_REVIEWER_ID,
  describeReviewerError,
  getDefaultReviewerFixtureAdapter,
} from "@/features/recruitment/components/reviewer/reviewer-utils";

export interface ApplicantProfileClientProps {
  adapter?: Pick<RecruitmentAdapter, "getReviewerApplication"> &
    Partial<Pick<RecruitmentAdapter, "transitionApplication" | "addReviewerNote">>;
  reviewerId?: ReviewerId;
  applicationId?: ApplicationId;
}

export default function ApplicantProfileClient({
  adapter,
  reviewerId = DEFAULT_FIXTURE_REVIEWER_ID,
  applicationId,
}: ApplicantProfileClientProps) {
  const params = useParams();
  const routeProfileId =
    typeof params?.profile === "string" ? params.profile : "";
  const resolvedApplicationId = applicationId ?? routeProfileId;

  const resolvedAdapter = useMemo(
    () => adapter ?? getDefaultReviewerFixtureAdapter(),
    [adapter],
  );

  const [reloadNonce, setReloadNonce] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [view, setView] = useState<ReviewerApplicationView | null>(null);
  const [loadError, setLoadError] = useState<{
    message: string;
    retryable: boolean;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDetail() {
      if (!resolvedApplicationId.trim()) {
        if (active) {
          setView(null);
          setLoadError({
            message: "Applicant record not found.",
            retryable: false,
          });
          setIsLoading(false);
        }
        return;
      }

      try {
        const result = await resolvedAdapter.getReviewerApplication({
          reviewerId,
          applicationId: recruitmentId("application", resolvedApplicationId),
        });

        if (!active) {
          return;
        }
        setView(result);
        setLoadError(null);
      } catch (error) {
        if (!active) {
          return;
        }
        const described = describeReviewerError(error);
        setView(null);
        setLoadError({
          message: described.message,
          retryable: described.retryable,
        });
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadDetail();

    return () => {
      active = false;
    };
  }, [resolvedAdapter, reviewerId, resolvedApplicationId, reloadNonce]);

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadNonce((n) => n + 1);
  };

  const handleTransitionStage = async (nextStage: ApplicationStage) => {
    if (!view || !resolvedAdapter.transitionApplication) return;
    const updated = await resolvedAdapter.transitionApplication({
      reviewerId,
      applicationId: view.application.id,
      stage: nextStage,
    });
    setView(updated);
  };

  const handleAddNote = async (body: string) => {
    if (!view || !resolvedAdapter.addReviewerNote) return;
    const note = await resolvedAdapter.addReviewerNote({
      reviewerId,
      applicationId: view.application.id,
      body,
    });
    setView((prev) =>
      prev ? { ...prev, notes: [...prev.notes, note] } : prev,
    );
  };

  const backHref = !resolvedAdapter.transitionApplication ? "/applicants" : `/applicants?reviewer=${encodeURIComponent(reviewerId)}`;

  return (
    <div
      style={recruitmentTheme}
      data-ui-tone="light"
      className={`${recruitmentTypography} mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-10 lg:col-span-full lg:row-start-2 lg:py-14`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-medium text-[var(--accent-foreground)]">
            Reviewer detail
          </span>
          <h1 className="ui-section-heading mt-1 text-[var(--recruitment-blue)]">
            Applicant Review
          </h1>
        </div>
        <PillLink compact href={backHref} direction="left">Back to applicants</PillLink>
      </div>

      {isLoading ? (
        <div
          role="status"
          className="rounded-2xl border border-[var(--border)] bg-white p-8 text-center text-sm text-[var(--muted-foreground)] shadow-sm"
        >
          Loading applicant details...
        </div>
      ) : loadError || !view ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800"
        >
          <h2 className="text-lg font-semibold">Unable to load applicant</h2>
          <p className="mt-1 text-sm">
            {loadError?.message ?? "Applicant record not found."}
          </p>
          {loadError?.retryable && (
            <PillButton
              compact
              type="button"
              onClick={handleRetry}
              className="mt-4 bg-white"
            >
              Try again
            </PillButton>
          )}
        </div>
      ) : (
        <ReviewerDetailPanel
          key={view.application.id}
          view={view}
          readOnly={!resolvedAdapter.transitionApplication}
          onTransitionStage={handleTransitionStage}
          onAddNote={handleAddNote}
        />
      )}
    </div>
  );
}
