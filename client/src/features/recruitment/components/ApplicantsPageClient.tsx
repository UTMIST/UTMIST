"use client";

import React, { useEffect, useMemo, useState } from "react";
import { YEAR_OPTIONS, YEAR_LABELS, normalizedYear } from "./candidate/candidate-form-utils";
import Image from "next/image";
import { Button, Input } from "@/shared/ui";
import {
  recruitmentTheme,
  recruitmentTypography,
  reviewerNavOffset,
} from "@/features/recruitment/components/recruitment-theme";
import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";
import {
  APPLICATION_STAGES,
  ApplicationStage,
  type DepartmentId,
  type PostingId,
  type RecruitmentAdapter,
  type ReviewerApplicationView,
  type ReviewerId,
  type ReviewerProfile,
} from "@/features/recruitment/types";
import { ReviewerTable } from "./reviewer/ReviewerTable";
import {
  APPLICATION_STAGE_LABELS,
  DEFAULT_FIXTURE_REVIEWER_ID,
  describeReviewerError,
  getDefaultReviewerFixtureAdapter,
  getReviewerDepartmentNames,
} from "@/features/recruitment/components/reviewer/reviewer-utils";

const emptyFilters = {
  search: "",
  stage: "all" as ApplicationStage | "all",
  posting: "all" as PostingId | "all",
  department: "all" as DepartmentId | "all",
  years: [] as string[],
  program: "",
  hasResume: false,
};

const control =
  "ui-focus mt-1 block h-10 w-full rounded-full border border-[var(--recruitment-border)] bg-white px-3 text-base font-normal text-[var(--recruitment-muted)] shadow-none";
const group = "space-y-2 border-t border-[var(--recruitment-rule)] pt-3.5";

export interface ApplicantsPageClientProps {
  adapter?: RecruitmentAdapter;
  reviewerId?: ReviewerId;
  initialReviewerId?: ReviewerId;
  showReviewerSwitcher?: boolean;
  reviewers?: readonly ReviewerProfile[];
}

export default function ApplicantsPageClient({
  adapter,
  reviewerId,
  initialReviewerId,
  showReviewerSwitcher = false,
  reviewers = recruitmentFixtureSeed.reviewers,
}: ApplicantsPageClientProps) {
  const resolvedAdapter = useMemo(
    () => adapter ?? getDefaultReviewerFixtureAdapter(),
    [adapter],
  );

  const [activeReviewerId, setActiveReviewerId] = useState<ReviewerId>(
    reviewerId ??
      initialReviewerId ??
      reviewers[0]?.id ??
      DEFAULT_FIXTURE_REVIEWER_ID,
  );
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [oldestFirst, setOldestFirst] = useState(true);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [results, setResults] = useState<readonly ReviewerApplicationView[]>(
    [],
  );
  const [knownPostings, setKnownPostings] = useState<
    readonly { id: PostingId; title: string; departmentId: DepartmentId }[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const activeReviewer = useMemo(
    () => reviewers.find((r) => r.id === activeReviewerId),
    [reviewers, activeReviewerId],
  );
  const departmentNames = useMemo(
    () => getReviewerDepartmentNames(activeReviewer),
    [activeReviewer],
  );

  useEffect(() => {
    let active = true;

    async function loadApplications() {
      try {
        const results = await resolvedAdapter.listReviewerApplications({
          reviewerId: activeReviewerId,
          departmentId:
            filters.department === "all" ? undefined : filters.department,
          search: filters.search.trim() || undefined,
          stages: filters.stage === "all" ? undefined : [filters.stage],
          postingId: filters.posting === "all" ? undefined : filters.posting,
        });

        if (!active) {
          return;
        }
        setResults(results);
        setKnownPostings((prev) => {
          const byId = new Map(prev.map((posting) => [posting.id, posting]));
          for (const { posting } of results) {
            byId.set(posting.id, {
              id: posting.id,
              title: posting.title,
              departmentId: posting.department.id,
            });
          }
          return Array.from(byId.values());
        });
        setLoadError(null);
      } catch (error) {
        if (!active) {
          return;
        }
        setResults([]);
        setLoadError(describeReviewerError(error).message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadApplications();

    return () => {
      active = false;
    };
  }, [resolvedAdapter, activeReviewerId, filters, reloadNonce]);

  const hasActiveFilters = Boolean(
    filters.search.trim() ||
    filters.program.trim() ||
    filters.years.length ||
    filters.hasResume ||
    filters.stage !== "all" ||
    filters.posting !== "all" ||
    filters.department !== "all",
  );
  const applications = useMemo(() => {
    const program = filters.program.trim().toLowerCase();
    return results
      .filter(
        ({ candidate }) =>
          (!filters.years.length ||
            filters.years.includes(normalizedYear(candidate.year))) &&
          (!program ||
            candidate.education?.fieldOfStudy
              .toLowerCase()
              .includes(program)) &&
          (!filters.hasResume || candidate.resumeUploadedAt),
      )
      .sort(
        (a, b) =>
          (oldestFirst ? 1 : -1) *
          (Date.parse(a.application.submittedAt) -
            Date.parse(b.application.submittedAt)),
      );
  }, [results, filters, oldestFirst]);

  const handleReviewerChange = (nextReviewerId: ReviewerId) => {
    if (nextReviewerId === activeReviewerId) return;
    setActiveReviewerId(nextReviewerId);
    setKnownPostings([]);
    setResults([]);
    setDraft(emptyFilters);
    setFilters(emptyFilters);
    setIsLoading(true);
    setLoadError(null);
  };

  const applyFilters = (next: typeof emptyFilters) => {
    if (next === filters && !loadError) return;
    setFilters(next);
    handleRetry();
  };
  const handleResetFilters = () => {
    setDraft(emptyFilters);
    applyFilters(emptyFilters);
  };

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadNonce((n) => n + 1);
  };

  return (
    <div
      style={recruitmentTheme}
      className={`${recruitmentTypography} ${reviewerNavOffset} mx-auto max-w-[1440px]`}
    >
      <header className="flex flex-wrap items-center justify-between gap-5 bg-[var(--recruitment-blue)] shadow-[0_0_0_100vmax_var(--recruitment-blue)] [clip-path:inset(0_-100vmax)] px-5 py-7 text-white sm:px-10 lg:min-h-[153px] lg:px-14">
        <h1 className="flex items-center gap-4 text-2xl lg:gap-6 lg:text-[32.5px]">
          <Image
            src="/recruitment/wordmark.png"
            width={204}
            height={62}
            alt="UTMIST"
            className="w-[120px] lg:w-[204px]"
          />
          MISTmatch
        </h1>
        <nav
          aria-label="Recruitment"
          className="flex items-center gap-2 sm:gap-4 lg:gap-14"
        >
          <div className="flex gap-2 rounded-full border border-[var(--brand-cyan)] bg-white/20 px-2 py-1 text-base sm:px-5 sm:py-2 sm:text-[22px]">
            <a
              href="#applications"
              className="flex min-h-9 items-center rounded-full bg-white/20 px-3 leading-snug sm:px-5"
            >
              Applications
            </a>
            <a
              href="#postingFilter"
              className="flex min-h-9 items-center rounded-full px-3 leading-snug hover:bg-white/20 sm:px-5"
            >
              Positions
            </a>
          </div>
          <Image
            src="/recruitment/reviewer.png"
            width={57}
            height={57}
            alt=""
            className="w-9 sm:w-[57px]"
          />
        </nav>
      </header>
      {!adapter && (
        <p className="px-5 py-3 text-sm sm:px-10 lg:px-14">
          Fixture data · Status changes are temporary and reset on reload.
        </p>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(270px,24.375%)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 px-5 pt-8 lg:col-start-2 lg:px-9 lg:pt-[70px] xl:pl-[68px] xl:pr-[113px]">
          <section
            className="relative grid grid-cols-3 gap-1 min-[360px]:gap-2 sm:gap-4 xl:gap-8"
            aria-label="Application summary"
          >
            {[
              {
                label: hasActiveFilters
                  ? "Matching applications"
                  : "Total applications",
                count: applications.length,
              },
              {
                label: "Interview",
                count: applications.filter(
                  ({ application }) =>
                    application.stage === ApplicationStage.InterviewScheduled ||
                    application.stage === ApplicationStage.Interviewed,
                ).length,
              },
              {
                label: "Accepted",
                count: applications.filter(
                  ({ application }) =>
                    application.stage === ApplicationStage.Accepted,
                ).length,
              },
            ].map(({ label, count }, index) => (
              <div
                key={label}
                className="flex min-w-0 flex-col justify-between rounded-[10px] border border-[var(--border)] bg-white px-1 py-2 min-[360px]:px-2 sm:min-h-[167px] sm:p-5 sm:pb-10"
              >
                <div className="flex items-center gap-4 text-[13px] leading-tight min-[360px]:text-sm sm:text-[17px] [&_img]:hidden sm:[&_img]:block">
                  <Image
                    src="/recruitment/application.svg"
                    width={25.5352}
                    height={22.1305}
                    alt=""
                  />
                  <span>{label}</span>
                </div>
                <p
                  className={`mt-3 text-3xl leading-none sm:text-[45px] ${index === 1 ? "text-[var(--recruitment-teal)]" : "text-[var(--recruitment-blue)]"}`}
                >
                  {isLoading || loadError ? "—" : count}
                </p>
              </div>
            ))}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[58px] -right-[58px] hidden h-[157px] w-[149px] rotate-20 overflow-hidden rounded-full xl:block"
            >
              <Image
                src="/recruitment/misty-moon.png"
                width={553}
                height={395}
                alt=""
                className="absolute left-[-106.3%] top-[-91.38%] h-[251.7%] w-[369.68%] max-w-none"
              />
            </div>
          </section>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            applyFilters(draft);
          }}
          className="relative row-start-2 mx-5 my-6 flex min-w-0 flex-col gap-3.5 rounded-xl bg-[var(--recruitment-surface)] p-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:m-0 lg:rounded-none lg:p-8 lg:before:absolute lg:before:inset-y-0 lg:before:right-full lg:before:w-screen lg:before:bg-[var(--recruitment-surface)]"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-2xl text-black">Filter by</h2>
            <button
              type="button"
              onClick={handleResetFilters}
              className="ui-focus text-[15px] font-medium text-[var(--recruitment-blue)] hover:underline"
            >
              Clear all
            </button>
          </div>
          <div className={group}>
            <h3 className="text-[19px] text-black">Department and position</h3>
            <label className="block font-medium">
              Department
              <select
                className={control}
                value={draft.department}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    department: event.target.value as DepartmentId | "all",
                    posting: "all",
                  })
                }
              >
                <option value="all">Any department</option>
                {activeReviewer?.departmentIds.map((id, i) => (
                  <option key={id} value={id}>
                    {departmentNames[i]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block font-medium">
              Position
              <select
                id="postingFilter"
                className={control + " scroll-mt-32"}
                value={draft.posting}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    posting: event.target.value as PostingId | "all",
                  })
                }
              >
                <option value="all">Any position</option>
                {knownPostings
                  .filter(
                    (p) =>
                      draft.department === "all" ||
                      p.departmentId === draft.department,
                  )
                  .map((posting) => (
                    <option key={posting.id} value={posting.id}>
                      {posting.title}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <div className={group}>
            <label htmlFor="reviewerSearch" className="block font-medium">
              Search candidate or posting
            </label>
            <Input
              id="reviewerSearch"
              className={control}
              placeholder="Name, email or position"
              value={draft.search}
              onChange={(event) =>
                setDraft({ ...draft, search: event.target.value })
              }
            />
            <label className="block font-medium" htmlFor="stageFilter">
              Stage
            </label>
            <select
              id="stageFilter"
              className={control}
              value={draft.stage}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  stage: event.target.value as ApplicationStage | "all",
                })
              }
            >
              <option value="all">All stages</option>
              {APPLICATION_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {APPLICATION_STAGE_LABELS[stage]}
                </option>
              ))}
            </select>
          </div>
          <div role="group" aria-labelledby="filter-year" className={group}>
            <h3 id="filter-year" className="text-[19px] text-black">
              Year of study
            </h3>
            {YEAR_OPTIONS.map((year) => (
              <label
                key={year}
                className="flex items-center gap-2.5 leading-[22px]"
              >
                <input
                  type="checkbox"
                  className="size-[18px] accent-[var(--recruitment-blue)]"
                  checked={draft.years.includes(year)}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      years: event.target.checked
                        ? [...draft.years, year]
                        : draft.years.filter((y) => y !== year),
                    })
                  }
                />
                {YEAR_LABELS[year]}
              </label>
            ))}
          </div>
          <div className={group}>
            <h3 className="text-[19px] text-black">Academic background</h3>
            <label htmlFor="filter-program" className="block font-medium">
              Discipline / program
            </label>
            <Input
              id="filter-program"
              className={control}
              value={draft.program}
              placeholder="Search program responses"
              onChange={(event) =>
                setDraft({ ...draft, program: event.target.value })
              }
            />
          </div>
          <div className={group}>
            <h3 className="text-[19px] text-black">Attachments</h3>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                className="size-[18px] accent-[var(--recruitment-blue)]"
                checked={draft.hasResume}
                onChange={(event) =>
                  setDraft({ ...draft, hasResume: event.target.checked })
                }
              />
              Has resume
            </label>
          </div>
          <div className={group}>
            <Button
              type="submit"
              variant="outline"
              size="lg"
              className="h-auto w-full justify-between rounded-full border-[var(--recruitment-border)] bg-[var(--recruitment-pill)] py-1 pl-4 pr-1 text-base text-[var(--recruitment-ink)]"
            >
              Apply filters{" "}
              <Image
                src="/recruitment/filter-arrow.svg"
                width={30}
                height={30}
                alt=""
              />
            </Button>
          </div>
          {showReviewerSwitcher && reviewers.length > 1 && !reviewerId && (
            <div className={group + " text-sm font-medium"}>
              <label htmlFor="preview-reviewer">Preview reviewer scope</label>
              <select
                id="preview-reviewer"
                className={control}
                aria-describedby="reviewer-departments"
                value={activeReviewerId}
                onChange={(e) =>
                  handleReviewerChange(e.target.value as ReviewerId)
                }
              >
                {reviewers.map((reviewer) => (
                  <option key={reviewer.id} value={reviewer.id}>
                    {reviewer.name}
                  </option>
                ))}
              </select>
              <p
                id="reviewer-departments"
                className="text-[var(--recruitment-muted)]"
              >
                {departmentNames.join(", ")}
              </p>
            </div>
          )}
        </form>

        <div
          id="applications"
          className="min-w-0 scroll-mt-20 space-y-4 px-5 pb-14 lg:col-start-2 lg:px-9 lg:pt-[70px] xl:px-[68px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[32px] text-black">Applications</h2>
            <span className="relative">
              <select
                aria-label="Sort by submission date"
                value={oldestFirst ? "oldest" : "newest"}
                onChange={(e) => setOldestFirst(e.target.value === "oldest")}
                className="ui-focus h-10 cursor-pointer appearance-none rounded-full border border-[var(--border)] bg-[var(--recruitment-surface)] pl-5 pr-9 font-medium"
              >
                <option value="oldest">Oldest first</option>
                <option value="newest">Newest first</option>
              </select>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-1"
              >
                ⌄
              </span>
            </span>
          </div>
          {/* Error state */}
          {loadError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={handleRetry}
                className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-red-800"
              >
                Try again
              </button>
            </div>
          )}

          {/* Results table */}
          <div>
            {isLoading ? (
              <div
                role="status"
                className="p-8 text-center text-sm text-[var(--muted-foreground)]"
              >
                Loading applications...
              </div>
            ) : applications.length === 0 ? (
              <div
                role="status"
                className="space-y-3 p-8 text-center text-sm text-[var(--muted-foreground)]"
              >
                <p>
                  {hasActiveFilters
                    ? "No applications match your current filters."
                    : "No applications found in your department queue."}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="rounded-lg border border-[var(--secondary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--secondary)] hover:bg-[var(--accent)]"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-7">
                {APPLICATION_STAGES.map((stage) => {
                  const stageApplications = applications.filter(
                    (view) => view.application.stage === stage,
                  );
                  if (!stageApplications.length) return null;
                  return (
                    <ReviewerTable
                      key={stage}
                      stage={stage}
                      rows={stageApplications}
                      adapter={resolvedAdapter}
                      reviewerId={activeReviewerId}
                      fixtureMode={showReviewerSwitcher}
                      onChanged={handleRetry}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
