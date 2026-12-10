"use client";

import React, { useState } from "react";
import {
  ApplicationStage,
  type ReviewerApplicationView,
} from "@/features/recruitment/types";
import { StageBadge } from "./StageBadge";
import {
  APPLICATION_STAGE_LABELS,
  describeReviewerError,
  formatReviewerDateTime,
  getReviewerStageActions,
} from "./reviewer-utils";

interface ReviewerDetailPanelProps {
  view: ReviewerApplicationView;
  onTransitionStage: (nextStage: ApplicationStage) => Promise<void>;
  onAddNote: (body: string) => Promise<void>;
}

export function ReviewerDetailPanel({
  view,
  onTransitionStage,
  onAddNote,
}: ReviewerDetailPanelProps) {
  const [transitioningStage, setTransitioningStage] =
    useState<ApplicationStage | null>(null);
  const [stageError, setStageError] = useState<string | null>(null);
  const [stageMessage, setStageMessage] = useState<string | null>(null);

  const [noteBody, setNoteBody] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteMessage, setNoteMessage] = useState<string | null>(null);
  const [isSavingNote, setIsSavingNote] = useState(false);

  const { application, candidate, posting, notes, stageHistory, interview } =
    view;
  const availableTransitions = getReviewerStageActions(application.stage);

  const answersByQuestionId = new Map(
    application.answers.map((entry) => [entry.questionId, entry.answer]),
  );

  const handleStageClick = async (nextStage: ApplicationStage) => {
    setStageError(null);
    setStageMessage(null);
    setTransitioningStage(nextStage);
    try {
      await onTransitionStage(nextStage);
      setStageMessage(
        `Stage updated to ${APPLICATION_STAGE_LABELS[nextStage]}.`,
      );
    } catch (error) {
      setStageError(describeReviewerError(error).message);
    } finally {
      setTransitioningStage(null);
    }
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNoteError(null);
    setNoteMessage(null);

    if (!noteBody.trim()) {
      setNoteError("Please enter a note before saving.");
      return;
    }

    setIsSavingNote(true);
    try {
      await onAddNote(noteBody.trim());
      setNoteBody("");
      setNoteMessage("Reviewer note added.");
    } catch (error) {
      setNoteError(describeReviewerError(error).message);
    } finally {
      setIsSavingNote(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header summary */}
      <section className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-xs font-medium text-[var(--accent-foreground)]">
                {posting.department.name}
              </span>
              <StageBadge stage={application.stage} />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">
              {candidate.name}
            </h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              Applying for{" "}
              <span className="font-semibold text-gray-900">
                {posting.title}
              </span>{" "}
              · Submitted {formatReviewerDateTime(application.submittedAt)}
            </p>
          </div>

          <div className="text-xs text-[var(--muted-foreground)]">
            Last updated {formatReviewerDateTime(application.updatedAt)}
          </div>
        </div>

        {/* Stage controls */}
        <div className="mt-6 border-t border-[var(--border)] pt-5">
          <h3 className="text-sm font-semibold text-gray-900">
            Stage controls
          </h3>
          {availableTransitions.length === 0 ? (
            <p className="mt-2 text-sm text-[var(--muted-foreground)]">
              This application is in a terminal stage (
              {APPLICATION_STAGE_LABELS[application.stage]}). No further stage
              transitions are available.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2.5">
              {availableTransitions.map((nextStage) => {
                const isPending = transitioningStage === nextStage;
                return (
                  <button
                    key={nextStage}
                    type="button"
                    disabled={transitioningStage !== null}
                    onClick={() => void handleStageClick(nextStage)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      nextStage === ApplicationStage.Accepted
                        ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                        : nextStage === ApplicationStage.Rejected
                          ? "border-rose-300 bg-white text-rose-700 hover:bg-rose-50"
                          : "border-[var(--secondary)] bg-white text-[var(--secondary)] hover:bg-[var(--accent)]"
                    }`}
                  >
                    {isPending
                      ? `Updating...`
                      : `Move to ${APPLICATION_STAGE_LABELS[nextStage]}`}
                  </button>
                );
              })}
            </div>
          )}

          {stageMessage && (
            <p
              role="status"
              className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm text-emerald-800"
            >
              {stageMessage}
            </p>
          )}
          {stageError && (
            <p
              role="alert"
              className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-sm text-red-700"
            >
              {stageError}
            </p>
          )}
        </div>
      </section>

      {/* Candidate details & interview context */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section
          aria-labelledby="candidate-details-heading"
          className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm"
        >
          <h3
            id="candidate-details-heading"
            className="text-base font-semibold text-gray-900"
          >
            Candidate profile
          </h3>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--muted-foreground)]">Email</dt>
              <dd className="font-medium text-gray-900">{candidate.email}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--muted-foreground)]">Phone</dt>
              <dd className="font-medium text-gray-900">
                {candidate.phone ?? "Not provided"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--muted-foreground)]">Year</dt>
              <dd className="font-medium text-gray-900">
                {candidate.year ?? "Not provided"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--muted-foreground)]">School</dt>
              <dd className="font-medium text-gray-900">
                {candidate.education?.school ?? "Not provided"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--muted-foreground)]">Field of study</dt>
              <dd className="font-medium text-gray-900">
                {candidate.education?.fieldOfStudy ?? "Not provided"}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[var(--muted-foreground)]">Resume</dt>
              <dd className="font-medium text-gray-900">
                {candidate.resumeUploadedAt
                  ? `Uploaded ${formatReviewerDateTime(candidate.resumeUploadedAt)}`
                  : "Not uploaded (wired in live integration)"}
              </dd>
            </div>
          </dl>
        </section>

        <section
          aria-labelledby="interview-context-heading"
          className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm"
        >
          <h3
            id="interview-context-heading"
            className="text-base font-semibold text-gray-900"
          >
            Interview &amp; stage history
          </h3>
          {interview ? (
            <div className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
              <p className="font-medium">
                Interview ({interview.status})
              </p>
              <p className="mt-0.5 text-xs">
                {formatReviewerDateTime(interview.startsAt, interview.timeZone)}{" "}
                ({interview.timeZone})
              </p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-[var(--muted-foreground)]">
              No interview currently booked.
            </p>
          )}

          <ol className="mt-4 space-y-2 border-t border-[var(--border)] pt-4 text-xs text-gray-700">
            {stageHistory.map((entry, idx) => (
              <li
                key={`${entry.changedAt}-${entry.to}-${idx}`}
                className="flex items-center justify-between gap-2"
              >
                <span>
                  {entry.from
                    ? `${APPLICATION_STAGE_LABELS[entry.from]} → ${APPLICATION_STAGE_LABELS[entry.to]}`
                    : `Entered ${APPLICATION_STAGE_LABELS[entry.to]}`}
                </span>
                <span className="text-[var(--muted-foreground)]">
                  {formatReviewerDateTime(entry.changedAt)}
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Application responses */}
      <section
        aria-labelledby="application-responses-heading"
        className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm"
      >
        <h3
          id="application-responses-heading"
          className="text-base font-semibold text-gray-900"
        >
          Application responses
        </h3>
        {posting.questions.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--muted-foreground)]">
            This posting has no custom questions.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {posting.questions.map((question) => (
              <div
                key={question.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--muted)] p-4"
              >
                <p className="text-sm font-semibold text-gray-900">
                  {question.prompt}
                </p>
                <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                  {answersByQuestionId.get(question.id) || "No response provided."}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Attributed reviewer notes (A9: free-text notes only, no score/rubric) */}
      <section
        aria-labelledby="reviewer-notes-heading"
        className="rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm"
      >
        <div>
          <h3
            id="reviewer-notes-heading"
            className="text-base font-semibold text-gray-900"
          >
            Reviewer notes
          </h3>
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">
            Internal to {posting.department.name} reviewers. Notes are never
            visible to candidates.
          </p>
        </div>

        {notes.length === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted-foreground)]">
            No reviewer notes yet.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {notes.map((note) => (
              <li
                key={note.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--muted)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted-foreground)]">
                  <span className="font-semibold text-gray-900">
                    {note.author.name}
                  </span>
                  <span>{formatReviewerDateTime(note.createdAt)}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-gray-800">
                  {note.body}
                </p>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleNoteSubmit} className="mt-5 space-y-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="reviewerNoteBody"
              className="text-sm font-medium text-gray-800"
            >
              Add a reviewer note
            </label>
            <textarea
              id="reviewerNoteBody"
              rows={3}
              value={noteBody}
              onChange={(e) => {
                setNoteBody(e.target.value);
                if (noteError) {
                  setNoteError(null);
                }
              }}
              placeholder="Share objective observations from the application or interview..."
              className={`w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] ${
                noteError ? "border-red-400" : "border-[var(--border)]"
              }`}
            />
          </div>

          {noteError && (
            <p role="alert" className="text-sm text-red-600">
              {noteError}
            </p>
          )}
          {noteMessage && (
            <p role="status" className="text-sm text-emerald-700">
              {noteMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={isSavingNote}
            style={
              isSavingNote
                ? undefined
                : { background: "var(--button-gradient)" }
            }
            className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
              isSavingNote
                ? "cursor-not-allowed bg-gray-200 text-gray-500"
                : "text-white hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] focus:ring-offset-2"
            }`}
          >
            {isSavingNote ? "Saving note..." : "Add note"}
          </button>
        </form>
      </section>
    </div>
  );
}
