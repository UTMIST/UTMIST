"use client";

import { VideoEditorDescription } from "./VideoEditorDescription";
import { FacultyQuestion, VideoEditorQuestions } from "./VideoEditorQuestions";
import {
  activeVideoAnswers,
  missingVideoAnswer,
  candidatePreviewSeed,
  videoEditor,
} from "./video-editor-fixture";
import { MistyDeck } from "./MistyDeck";
import { Button, PillLink, PublicSiteHero, Textarea } from "@/shared/ui";
import {
  recruitmentTheme,
  recruitmentTypography,
} from "@/features/recruitment/components/recruitment-theme";
import React, { useEffect, useMemo, useState } from "react";
import {
  createFixtureRecruitmentAdapter,
  recruitmentFixtureSeed,
} from "@/features/recruitment/adapters";
import type {
  ApplicationAnswer,
  CandidateApplicationView,
  CandidateId,
  CandidateProfile,
  Posting,
  PostingId,
  RecruitmentAdapter,
} from "@/features/recruitment/types";
import { CandidateProfileSection } from "./CandidateProfileSection";
import { CandidateApplicationsList } from "./CandidateApplicationsList";
import { PostingSelector } from "./PostingSelector";
import {
  formatDisplayDate,
  buildCandidateProfileUpdate,
  describeAdapterError,
  profileToDraft,
  validateCandidateProfileDraft,
  validatePostingAnswers,
  type CandidateProfileDraft,
} from "./candidate-form-utils";

/**
 * Seeded fixture postings close on 2027-01-15; pin the preview clock inside
 * that window so local previews stay interactive regardless of wall-clock date.
 */
export const DEFAULT_FIXTURE_PREVIEW_NOW = "2026-11-01T15:00:00.000Z";
export const DEFAULT_FIXTURE_CANDIDATE_ID: CandidateId =
  recruitmentFixtureSeed.candidates[0].id;

export interface CandidateApplicationFlowProps {
  adapter?: RecruitmentAdapter;
  candidateId?: CandidateId;
  initialPostingId?: PostingId;
}

export function CandidateApplicationFlow({
  adapter,
  candidateId = DEFAULT_FIXTURE_CANDIDATE_ID,
  initialPostingId,
}: CandidateApplicationFlowProps) {
  const defaultAdapter = useMemo(
    () =>
      createFixtureRecruitmentAdapter({
        seed: candidatePreviewSeed,
        now: () => new Date(DEFAULT_FIXTURE_PREVIEW_NOW),
      }),
    [],
  );
  const resolvedAdapter = adapter ?? defaultAdapter;

  const [choosingPosting, setChoosingPosting] = useState(false);
  const [loadNonce, setLoadNonce] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [candidate, setCandidate] = useState<CandidateProfile | null>(null);
  const [draft, setDraft] = useState<CandidateProfileDraft>({
    name: "",
    phone: "",
    year: "",
    school: "",
    fieldOfStudy: "",
    educationLevel: "Undergraduate",
    graduationMonth: "",
    graduationYear: "",
  });
  const [postings, setPostings] = useState<readonly Posting[]>([]);
  const [applications, setApplications] = useState<
    readonly CandidateApplicationView[]
  >([]);
  const [selectedPostingId, setSelectedPostingId] = useState<PostingId | null>(
    null,
  );
  const [answersByPosting, setAnswersByPosting] = useState<
    Record<string, Record<string, string>>
  >({});

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileStatusMessage, setProfileStatusMessage] = useState<string>();
  const [profileErrorMessage, setProfileErrorMessage] = useState<string>();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedApplication, setSubmittedApplication] =
    useState<CandidateApplicationView | null>(null);

  useEffect(() => {
    let active = true;

    async function loadCandidateWorkspace() {
      try {
        const [loadedCandidate, loadedPostings, loadedApplications] =
          await Promise.all([
            resolvedAdapter.getCandidate(candidateId),
            resolvedAdapter.listOpenPostings(),
            resolvedAdapter.listCandidateApplications(candidateId),
          ]);

        if (!active) {
          return;
        }

        setCandidate(loadedCandidate);
        setDraft(profileToDraft(loadedCandidate));
        setPostings(loadedPostings);
        setApplications(loadedApplications);
        setLoadError(null);

        if (
          initialPostingId &&
          loadedPostings.some((posting) => posting.id === initialPostingId)
        ) {
          setSelectedPostingId(initialPostingId);
        } else if (
          !adapter &&
          loadedPostings.some((posting) => posting.id === videoEditor.id)
        ) {
          setSelectedPostingId(videoEditor.id);
        }
      } catch (error) {
        if (!active) {
          return;
        }
        const described = describeAdapterError(error);
        setLoadError(described.message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadCandidateWorkspace();

    return () => {
      active = false;
    };
  }, [adapter, resolvedAdapter, candidateId, initialPostingId, loadNonce]);

  const appliedPostingIds = useMemo(
    () => new Set(applications.map((application) => application.posting.id)),
    [applications],
  );

  const selectedPosting = useMemo(
    () => postings.find((posting) => posting.id === selectedPostingId) ?? null,
    [postings, selectedPostingId],
  );

  const isVideoEditor = !adapter && selectedPosting?.id === videoEditor.id;
  const currentAnswers = useMemo(
    () => (selectedPosting ? (answersByPosting[selectedPosting.id] ?? {}) : {}),
    [answersByPosting, selectedPosting],
  );

  const handleRetryLoad = () => {
    setIsLoading(true);
    setLoadError(null);
    setLoadNonce((nonce) => nonce + 1);
  };

  const handleSelectPosting = (postingId: PostingId) => {
    setSelectedPostingId(postingId);
    setFieldErrors({});
    setSubmitError(null);
    setSubmittedApplication(null);
  };

  const handleProfileFieldChange = (
    field: keyof CandidateProfileDraft,
    value: string,
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    setProfileStatusMessage(undefined);
    setProfileErrorMessage(undefined);
    setFieldErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleAnswerChange = (questionId: string, value: string) => {
    if (!selectedPosting) {
      return;
    }
    const postingId = selectedPosting.id;
    setAnswersByPosting((prev) => ({
      ...prev,
      [postingId]: {
        ...(prev[postingId] ?? {}),
        [questionId]: value,
      },
    }));
    const errorKey = `answers.${questionId}`;
    setFieldErrors((prev) => {
      if (!prev[errorKey]) {
        return prev;
      }
      const next = { ...prev };
      delete next[errorKey];
      return next;
    });
  };

  const handleSaveProfile = async () => {
    setProfileStatusMessage(undefined);
    setProfileErrorMessage(undefined);

    const validationErrors = validateCandidateProfileDraft(draft);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors((prev) => ({ ...prev, ...validationErrors }));
      setProfileErrorMessage("Please fix the highlighted profile fields.");
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await resolvedAdapter.updateCandidate(
        candidateId,
        buildCandidateProfileUpdate(draft),
      );
      setCandidate(updated);
      setDraft(profileToDraft(updated));
      setProfileStatusMessage("Profile changes saved.");
    } catch (error) {
      const described = describeAdapterError(error);
      if (described.field) {
        setFieldErrors((prev) => ({
          ...prev,
          [described.field!]: described.message,
        }));
      }
      setProfileErrorMessage(described.message);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmittedApplication(null);
    setProfileStatusMessage(undefined);
    setProfileErrorMessage(undefined);

    const nextErrors: Record<string, string> = {
      ...validateCandidateProfileDraft(draft),
    };

    if (!selectedPosting) {
      nextErrors.posting = "Please select a posting before submitting.";
    } else {
      Object.assign(
        nextErrors,
        validatePostingAnswers(selectedPosting, currentAnswers),
      );
      if (isVideoEditor && currentAnswers.membership) {
        const missing = missingVideoAnswer(currentAnswers);
        if (missing) {
          setSubmitError("Please complete the required question “" + missing + "”");
          return;
        }
      }
      if (
        isVideoEditor &&
        (currentAnswers.interest?.match(/\S+/g)?.length ?? 0) > 200
      ) {
        setSubmitError("Keep your response to 200 words or fewer.");
        return;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSubmitError("Please complete all required fields before submitting.");
      return;
    }

    if (!selectedPosting) {
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const updatedCandidate = await resolvedAdapter.updateCandidate(
        candidateId,
        buildCandidateProfileUpdate(draft),
      );
      setCandidate(updatedCandidate);
      setDraft(profileToDraft(updatedCandidate));

      const submittedAnswers = isVideoEditor
        ? activeVideoAnswers(currentAnswers)
        : currentAnswers;
      const answers: ApplicationAnswer[] = selectedPosting.questions
        .filter(
          (question) =>
            !isVideoEditor || Object.hasOwn(submittedAnswers, question.id),
        )
        .map((question) => ({
          questionId: question.id,
          answer: (submittedAnswers[question.id] ?? "").trim(),
        }));

      const created = await resolvedAdapter.submitApplication({
        candidateId,
        postingId: selectedPosting.id,
        answers,
      });

      setSubmittedApplication(created);
      setApplications((prev) => [created, ...prev]);
      setAnswersByPosting((prev) => {
        const next = { ...prev };
        delete next[selectedPosting.id];
        return next;
      });
    } catch (error) {
      const described = describeAdapterError(error);
      if (described.field) {
        setFieldErrors((prev) => ({
          ...prev,
          [described.field!]: described.message,
        }));
      }
      setSubmitError(
        described.retryable
          ? `${described.message} Please try again.`
          : described.message,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div
          role="status"
          className="rounded-2xl border border-[var(--border)] bg-white p-8 text-center text-sm text-[var(--muted-foreground)] shadow-sm"
        >
          Loading candidate profile and open postings...
        </div>
      </div>
    );
  }

  if (loadError || !candidate) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800"
        >
          <h1 className="text-lg font-semibold">
            Unable to load recruitment portal
          </h1>
          <p className="mt-1 text-sm">
            {loadError ?? "Candidate profile could not be loaded."}
          </p>
          <button
            type="button"
            onClick={handleRetryLoad}
            className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-800"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const postingDetail = selectedPosting && (isVideoEditor
    ? selectedPosting.summary
    : "Closes " + formatDisplayDate(selectedPosting.closesAt));

  return (
    <main>
      <PublicSiteHero
        headingId="candidate-role-title"
        eyebrow="Recruitment preview. Use sample data."
        title={selectedPosting?.title ?? "Apply to UTMIST"}
        description={
          selectedPosting
            ? selectedPosting.department.name + " department · " + postingDetail
            : "Explore open positions and choose a role."
        }
        actions={(
          <PillLink
            href={selectedPosting ? "#candidate-application" : "#open-positions"}
            tone="dark"
            direction="down"
          >
            {selectedPosting ? "Apply now" : "See roles"}
          </PillLink>
        )}
      />
      <div
        style={recruitmentTheme}
        data-ui-tone="light"
        className={recruitmentTypography + " mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-10"}
      >
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_306px]">
          <div>
            {!adapter && selectedPosting && (
              <Button
                type="button"
                variant="outline"
                aria-expanded={choosingPosting}
                aria-controls="open-positions"
                onClick={() => setChoosingPosting(!choosingPosting)}
              >
                {choosingPosting ? "Close open positions" : "Back to Open Positions"}
              </Button>
            )}
            <div
              id="open-positions"
              tabIndex={-1}
              hidden={!adapter && !!selectedPosting && !choosingPosting}
              className="scroll-mt-28 py-6"
            >
              <PostingSelector
                postings={postings}
                selectedPostingId={selectedPostingId}
                appliedPostingIds={appliedPostingIds}
                error={fieldErrors.posting}
                onSelect={handleSelectPosting}
              />
            </div>
            {selectedPosting && (
              <section aria-label="Selected posting" className="ui-section-copy mt-4 space-y-3">
                {!isVideoEditor && <p>{selectedPosting.summary}</p>}
                <p>{selectedPosting.description}</p>
              </section>
            )}
          </div>
          <div className="flex min-w-0 justify-center">
            <MistyDeck />
          </div>
        </div>
        {isVideoEditor && <VideoEditorDescription />}

        <form
          id="candidate-application"
          tabIndex={-1}
          noValidate={!isVideoEditor}
          onSubmit={handleSubmit}
          className="scroll-mt-24 space-y-10 rounded-[22px] [&_input]:scroll-mt-24 [&_textarea]:scroll-mt-24 bg-[var(--recruitment-surface)] px-3 py-8 min-[360px]:px-5 sm:px-10 lg:px-16 lg:py-14"
        >
          <div className="space-y-2.5">
            <h2 className="ui-section-heading">
              Apply for this position
            </h2>
            <p className="ui-section-copy">
              {isVideoEditor
                ? "2026–27 UTMIST application"
                : (selectedPosting?.title ?? "Choose your next role at UTMIST")}
            </p>
            <p className="text-sm text-muted-foreground">
              * Required
            </p>
          </div>

          <CandidateProfileSection
            facultyQuestion={
              isVideoEditor ? (
                <FacultyQuestion
                  answers={currentAnswers}
                  onAnswer={handleAnswerChange}
                />
              ) : undefined
            }
            email={candidate.email}
            draft={draft}
            errors={fieldErrors}
            isSavingProfile={isSavingProfile}
            profileStatusMessage={profileStatusMessage}
            profileErrorMessage={profileErrorMessage}
            onChange={handleProfileFieldChange}
            onSaveProfile={handleSaveProfile}
          />

          {isVideoEditor ? (
            <VideoEditorQuestions
              key={submittedApplication?.id ?? "editing"}
              answers={currentAnswers}
              onAnswer={handleAnswerChange}
            />
          ) : (
            <>
              <section
                aria-labelledby="posting-questions-heading"
                className="space-y-7 border-t border-[var(--recruitment-rule)] pt-3"
              >
                <div>
                  <h2
                    id="posting-questions-heading"
                    className="text-xl font-semibold"
                  >
                    02  /  Application questions
                  </h2>
                  {selectedPosting ? (
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      Applying to{" "}
                      <span className="font-semibold text-gray-900">
                        {selectedPosting.title}
                      </span>{" "}
                      ({selectedPosting.department.name}) —{" "}
                      {selectedPosting.description}
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-[var(--muted-foreground)]">
                      Select a posting above to view its application questions.
                    </p>
                  )}
                </div>

                {selectedPosting && (
                  <div className="space-y-7">
                    {selectedPosting.questions.map((question) => {
                      const errorKey = `answers.${question.id}`;
                      const errorMessage = fieldErrors[errorKey];
                      const inputId = `question-${question.id}`;

                      return (
                        <div key={question.id} className="flex flex-col gap-1.5">
                          <label
                            htmlFor={inputId}
                            className="text-lg font-medium sm:text-xl"
                          >
                            {question.prompt}
                            {question.required && (
                              <span className="ml-1 text-red-600">*</span>
                            )}
                          </label>
                          <Textarea
                            id={inputId}
                            rows={7}
                            value={currentAnswers[question.id] ?? ""}
                            onChange={(e) =>
                              handleAnswerChange(question.id, e.target.value)
                            }
                            aria-invalid={Boolean(errorMessage)}
                            aria-describedby={
                              errorMessage ? `${inputId}-error` : undefined
                            }
                            className={`min-h-44 w-full rounded-md border bg-white px-4 py-3 text-base shadow-none focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] ${
                              errorMessage
                                ? "border-red-400"
                                : "border-[var(--recruitment-border)]"
                            }`}
                            placeholder="Write your response..."
                          />
                          <span className="self-end text-sm text-[var(--recruitment-muted)]">
                            {currentAnswers[question.id]?.match(/\S+/g)?.length ??
                              0}{" "}
                            words
                          </span>
                          {errorMessage && (
                            <p
                              id={`${inputId}-error`}
                              className="text-xs text-red-600"
                            >
                              {errorMessage}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section aria-label="Resume status" className="space-y-2.5">
                <h3 className="text-xl">Resume or CV</h3>
                <div className="grid min-h-32 place-content-center gap-2 rounded-md border border-[var(--recruitment-border)] bg-white p-5 text-center">
                  <span className="mx-auto rounded-full bg-[var(--recruitment-surface)] px-5 py-2 font-medium">
                    {candidate.resumeUploadedAt
                      ? "Resume on file"
                      : "No resume on file"}
                  </span>
                  <p className="text-sm text-[var(--recruitment-muted)]">
                    {candidate.resumeUploadedAt
                      ? "Updated " + formatDisplayDate(candidate.resumeUploadedAt)
                      : "File uploads are unavailable in this preview."}
                  </p>
                </div>
              </section>
            </>
          )}
          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {submitError}
            </div>
          )}

          {submittedApplication && (
            <div
              role="status"
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
            >
              Application submitted for{" "}
              <span className="font-semibold">
                {submittedApplication.posting.title}
              </span>{" "}
              ({submittedApplication.posting.department.name}). Current status:{" "}
              <span className="font-semibold">
                {submittedApplication.stageLabel}
              </span>
              .
            </div>
          )}

          <div className="flex items-center justify-end">
            <Button
              size="lg"
              type="submit"
              disabled={isSubmitting || postings.length === 0}
              style={
                isSubmitting || postings.length === 0
                  ? undefined
                  : { background: "var(--recruitment-action)" }
              }
              className={`h-auto w-full rounded-full px-[30px] py-[17px] text-base font-medium transition sm:w-auto ${
                isSubmitting || postings.length === 0
                  ? "cursor-not-allowed bg-gray-200 text-gray-500"
                  : "text-white hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-[var(--secondary)] focus:ring-offset-2"
              }`}
            >
              {isSubmitting ? "Submitting application..." : "Submit application"}
            </Button>
          </div>
        </form>
        <CandidateApplicationsList applications={applications} />
      </div>
    </main>
  );
}
