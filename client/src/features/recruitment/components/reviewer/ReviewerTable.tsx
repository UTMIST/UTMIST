"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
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

interface TableProps {
  stage: ApplicationStage;
  rows: readonly ReviewerApplicationView[];
  adapter: RecruitmentAdapter;
  reviewerId: ReviewerId;
  fixtureMode?: boolean;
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
  async function changeStage(next: ApplicationStage) {
    if (!actions.includes(next) || pending) return;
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
      <div className="relative">
        <select
          aria-label={`Change status for ${view.candidate.name}`}
          value={stage}
          disabled={pending || !actions.length}
          onChange={(event) =>
            void changeStage(event.target.value as ApplicationStage)
          }
          className={`ui-focus h-9 w-full cursor-pointer appearance-none rounded-full pl-3 pr-6 text-base disabled:pr-3 disabled:cursor-default disabled:text-center ${APPLICATION_STAGE_STYLES[stage]}`}
        >
          <option value={stage}>
            {pending ? "Saving…" : APPLICATION_STAGE_LABELS[stage]}
          </option>
          {actions.map((action) => (
            <option value={action} key={action}>
              {APPLICATION_STAGE_LABELS[action]}
            </option>
          ))}
        </select>
        {!!actions.length && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1"
          >
            ⌄
          </span>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-1 max-w-48 text-sm text-red-800">
          {error}
        </p>
      )}
    </>
  );
}

export function ReviewerTable({ stage, rows, ...controls }: TableProps) {
  const label = APPLICATION_STAGE_LABELS[stage];
  return (
    <section aria-labelledby={`stage-${stage}`} className="space-y-2.5">
      <h3
        id={`stage-${stage}`}
        className="flex items-center gap-3 text-2xl text-black"
      >
        {label}
        <span
          aria-label={`${rows.length} applications`}
          className="min-w-[34px] rounded-full border border-[var(--recruitment-rule)] bg-[var(--recruitment-pill)] px-2 py-0.5 text-center text-base text-[var(--recruitment-blue)]"
        >
          {rows.length}
        </span>
      </h3>
      <div className="overflow-x-auto rounded-[10px] border border-[var(--border)]">
        <table
          aria-label={label + " applications"}
          className="block w-full min-[1180px]:table divide-y divide-[var(--border)] text-left text-base"
        >
          <thead className="bg-[var(--recruitment-surface)] text-black max-[1180px]:sr-only">
            <tr className="[&_th]:px-2 [&_th]:py-2 [&_th]:font-medium">
              <th className="pl-[18px]!">Applicant</th>
              <th>Submitted</th>
              <th>Resume</th>
              <th>Change status</th>
              <th>Full application</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)] bg-white max-[1180px]:block">
            {rows.map((view) => {
              const { application, candidate, posting } = view;
              const detailHref = `/applicants/${encodeURIComponent(application.id)}?reviewer=${encodeURIComponent(controls.reviewerId)}${controls.fixtureMode ? "&fixture=1" : ""}`;
              const submitted = new Date(application.submittedAt);
              return (
                <tr
                  key={application.id}
                  className="hover:bg-[var(--muted)] max-[1180px]:grid max-[1180px]:grid-cols-[minmax(0,1fr)_auto] max-[1180px]:items-center max-[1180px]:p-3 min-[1180px]:[&_td]:px-2 [&_td]:py-1.5"
                >
                  <td className="min-[1180px]:pl-[18px]! max-[1180px]:col-span-2 [overflow-wrap:anywhere]">
                    <Link
                      href={detailHref}
                      className="ui-focus text-[21px] leading-6 hover:underline"
                    >
                      {candidate.name}
                    </Link>
                    <div className="leading-5 text-[var(--recruitment-muted)]">
                      {posting.department.name} · {posting.title}
                    </div>
                  </td>
                  <td className="whitespace-nowrap leading-5">
                    <span className="sr-only">Submitted </span>
                    <time dateTime={application.submittedAt}>
                      {date.format(submitted)}
                      <span className="block text-sm text-[var(--recruitment-muted)]">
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
                  <td className="min-[1180px]:w-[205px] max-[480px]:col-span-2">
                    <StageControl view={view} {...controls} />
                  </td>
                  <td className="min-[1180px]:w-[146px] min-[1180px]:pr-[18px]! max-[480px]:col-span-2 max-[1180px]:min-w-28">
                    <Link
                      href={detailHref}
                      aria-label={`View application for ${candidate.name}`}
                      className="ui-focus flex items-center justify-between gap-3 rounded-full border border-[var(--recruitment-border)] bg-[var(--recruitment-pill)] py-[5px] pl-3 pr-[5px]"
                    >
                      View{" "}
                      <Image
                        src="/recruitment/view-arrow.svg"
                        width={24}
                        height={24}
                        alt=""
                      />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
