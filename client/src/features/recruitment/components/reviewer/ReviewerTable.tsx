"use client";

import { useState } from "react";
import Link from "next/link";
import { StageBadge } from "./StageBadge";
import { NativeSelect } from "@/shared/ui";
import { ReviewerTableGroup, ReviewerTableLink } from "./ReviewerTableGroup";
import {
  ApplicationStage,
  type RecruitmentAdapter,
  type ReviewerApplicationView,
  type ReviewerId,
} from "@/features/recruitment/types";
import {
  APPLICATION_STAGE_LABELS,
  APPLICATION_STAGE_STYLES,
  describeReviewerError,
  getReviewerStageActions,
} from "./reviewer-utils";

// Submission times are stored in UTC and shown in the reviewer's local zone.
// The table only renders after the client-side load, so this never runs during SSR.
const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "2-digit",
  year: "numeric",
});
const time = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});
// Only the database view has a resume route; fixture rows stay plain text, as in ReviewerDetailPanel.
const resumePill = "whitespace-nowrap min-[1180px]:inline-block min-[1180px]:min-w-24 min-[1180px]:rounded-full min-[1180px]:border min-[1180px]:border-[var(--recruitment-border)] min-[1180px]:px-3 min-[1180px]:py-1.5";
const stageHeadings: Partial<Record<ApplicationStage, string>> = {
  [ApplicationStage.InReview]: "In Review",
  [ApplicationStage.InterviewScheduled]: "Interview Scheduled",
};

interface TableProps {
  stage: ApplicationStage;
  rows: readonly ReviewerApplicationView[];
  adapter: Partial<Pick<RecruitmentAdapter, "transitionApplication">>;
  reviewerId: ReviewerId;
  onChanged: () => void;
}

function StageControl({
  view,
  adapter,
  reviewerId,
  onChanged,
}: Omit<TableProps, "rows" | "stage"> & { view: ReviewerApplicationView }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const { stage, id } = view.application;
  const actions = getReviewerStageActions(stage);
  const selectedLabel = pending ? "Saving…" : APPLICATION_STAGE_LABELS[stage];
  async function changeStage(next: ApplicationStage) {
    if (!adapter.transitionApplication || !actions.includes(next) || pending) return;
    setPending(true);
    setError("");
    try {
      await adapter.transitionApplication({
        applicationId: id,
        reviewerId,
        stage: next,
      });
      onChanged();
    } catch (cause) {
      setError(describeReviewerError(cause).message);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <NativeSelect
        aria-label={`Change status for ${view.candidate.name}`}
        title={selectedLabel}
        value={stage}
        disabled={pending || !actions.length}
        showChevron={actions.length > 0}
        containerClassName="block w-fit max-w-full min-[1180px]:mx-auto min-[1180px]:w-[10.5rem]"
        onChange={(event) =>
          void changeStage(event.target.value as ApplicationStage)
        }
        className={`h-9 truncate border-transparent text-sm disabled:text-center ${APPLICATION_STAGE_STYLES[stage]}`}
      >
        <option value={stage}>{selectedLabel}</option>
        {actions.map((action) => (
          <option value={action} key={action}>
            {APPLICATION_STAGE_LABELS[action]}
          </option>
        ))}
      </NativeSelect>
      {error && (
        <p role="alert" className="mt-1 max-w-48 text-sm text-red-800 min-[1180px]:mx-auto">
          {error}
        </p>
      )}
    </>
  );
}

export function ReviewerTable({ stage, rows, ...controls }: TableProps) {
  const heading = stageHeadings[stage] ?? APPLICATION_STAGE_LABELS[stage];
  return (
    <ReviewerTableGroup title={heading} count={rows.length} itemName="applications">
      <thead>
        <tr>
          <th scope="col">Applicant</th>
          <th scope="col">Submitted</th>
          <th scope="col">Resume</th>
          <th scope="col">{controls.adapter.transitionApplication ? "Change status" : "Status"}</th>
          <th scope="col">Review</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border bg-white">
        {rows.map((view) => {
          const { application, candidate, posting } = view;
          const detailHref = `/applicants/${encodeURIComponent(view.reviewReference ?? application.id)}` +
            (controls.adapter.transitionApplication ? `?reviewer=${encodeURIComponent(controls.reviewerId)}` : "");
          const submitted = new Date(application.submittedAt);
          return (
            <tr
              key={application.id}
              className="hover:bg-[var(--muted)]"
            >
              <td className="wrap-anywhere">
                <Link
                  href={detailHref}
                  className="ui-focus text-base font-medium leading-6 hover:underline"
                >
                  {candidate.name}
                </Link>
                <div className="text-sm leading-5 text-muted-foreground">
                  {posting.department.name} · {posting.title}
                </div>
              </td>
              <td className="leading-5 max-[1180px]:col-span-full max-[1180px]:text-sm min-[1180px]:whitespace-nowrap">
                <span className="text-muted-foreground min-[1180px]:sr-only">Submitted </span>
                <time dateTime={application.submittedAt}>
                  {date.format(submitted)}{" "}
                  <span className="inline-block text-sm text-muted-foreground min-[1180px]:block">
                    {time.format(submitted)}
                  </span>
                </time>
              </td>
              <td className="reviewer-row-details-end text-sm">
                <span className="text-muted-foreground min-[1180px]:sr-only">Resume </span>
                <span aria-hidden="true" className="text-muted-foreground min-[1180px]:hidden">· </span>
                {!candidate.resumeUploadedAt ? (
                  <span className={`${resumePill} text-muted-foreground`}>No file</span>
                ) : controls.adapter.transitionApplication ? (
                  <span className={`${resumePill} text-[var(--recruitment-teal)]`}>On file</span>
                ) : (
                  <a
                    download
                    href={`/api/recruitment/reviews/${encodeURIComponent(view.reviewReference ?? application.id)}/resume`}
                    className={`${resumePill} ui-focus text-[var(--recruitment-teal)] underline-offset-2 hover:underline`}
                  >
                    On file<span className="sr-only">, download resume for {candidate.name}</span>
                  </a>
                )}
              </td>
              <td>
                {controls.adapter.transitionApplication ? <StageControl view={view} {...controls} /> : <StageBadge stage={stage} />}
              </td>
              <td className="reviewer-row-review text-center">
                <ReviewerTableLink href={detailHref} label={`View application for ${candidate.name}`} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </ReviewerTableGroup>
  );
}
