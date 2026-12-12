"use client";

import React from "react";
import type { CandidateApplicationView } from "@/features/recruitment/types";
import { formatDisplayDate } from "./candidate-form-utils";

interface CandidateApplicationsListProps {
  applications: readonly CandidateApplicationView[];
}

export function CandidateApplicationsList({
  applications,
}: CandidateApplicationsListProps) {
  return (
    <section
      aria-labelledby="candidate-applications-heading"
      className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm"
    >
      <h2
        id="candidate-applications-heading"
        className="text-lg font-semibold text-gray-900"
      >
        Your submitted applications
      </h2>

      {applications.length === 0 ? (
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          You have not submitted any applications yet.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[var(--border)]">
          {applications.map((application) => (
            <li
              key={application.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
            >
              <div>
                <p className="font-medium text-gray-900">
                  {application.posting.title}
                </p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {application.posting.department.name} · Submitted{" "}
                  {formatDisplayDate(application.submittedAt)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-medium text-[var(--accent-foreground)]">
                  {application.decision
                    ? `${application.stageLabel}: ${application.decision}`
                    : application.stageLabel}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
