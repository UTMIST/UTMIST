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

const date = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});
const time = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
});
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
        containerClassName="block min-[1180px]:w-[10.5rem]"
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
        <p role="alert" className="mt-1 max-w-48 text-sm text-red-800">
          {error}
        </p>
      )}
    </>
  );
}

export function ReviewerTable({ stage, rows, ...controls }: TableProps) {
  const heading = stageHeadings[stage] ?? APPLICATION_STAGE_LABELS[stage];
  return (
    <ReviewerTableGroup title={heading} count={rows.length} itemName="applications" className="block min-[1180px]:table">
      <thead className="max-[1180px]:sr-only">
        <tr>
          <th scope="col">Applicant</th>
          <th scope="col">Submitted</th>
          <th scope="col">Resume</th>
          <th scope="col">{controls.adapter.transitionApplication ? "Change Status" : "Status"}</th>
          <th scope="col" className="whitespace-nowrap">Full Application</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border bg-white max-[1180px]:block">
        {rows.map((view) => {
          const { application, candidate, posting } = view;
          const detailHref = `/applicants/${encodeURIComponent(view.reviewReference ?? application.id)}` +
            (controls.adapter.transitionApplication ? `?reviewer=${encodeURIComponent(controls.reviewerId)}` : "");
          const submitted = new Date(application.submittedAt);
          return (
            <tr
              key={application.id}
              className="hover:bg-[var(--muted)] max-[1180px]:grid max-[1180px]:grid-cols-[minmax(0,1fr)_auto] max-[1180px]:items-center max-[1180px]:p-3"
            >
              <td className="max-[1180px]:col-span-2 [overflow-wrap:anywhere]">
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
              <td className="whitespace-nowrap leading-5">
                <span className="sr-only">Submitted </span>
                <time dateTime={application.submittedAt}>
                  {date.format(submitted)}
                  <span className="block text-sm text-muted-foreground">
                    {time.format(submitted)} UTC
                  </span>
                </time>
              </td>
              <td>
                <span className="sr-only">Resume </span>
                <span className="block whitespace-nowrap rounded-full border border-[var(--recruitment-border)] px-3 py-1.5 text-center text-sm text-[var(--recruitment-teal)]">
                  {candidate.resumeUploadedAt ? "On file" : "No file"}
                </span>
              </td>
              <td className="min-[1180px]:w-px max-[480px]:col-span-2">
                {controls.adapter.transitionApplication ? <StageControl view={view} {...controls} /> : <StageBadge stage={stage} />}
              </td>
              <td className="min-[1180px]:w-px max-[480px]:col-span-2">
                <ReviewerTableLink
                  href={detailHref}
                  label={`View application for ${candidate.name}`}
                />
              </td>
            </tr>
          );
        })}
      </tbody>
    </ReviewerTableGroup>
  );
}
