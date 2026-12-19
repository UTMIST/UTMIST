"use client";

import React, { useEffect, useMemo, useState } from "react";
import { YEAR_OPTIONS, YEAR_LABELS, memberYear, normalizedYear } from "./candidate/candidate-form-utils";
import { Disclosure, Input, NativeSelect, PillButton } from "@/shared/ui";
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
import type { ReviewQueuePage, ReviewQueueQuery } from "@/features/recruitment/types/review-queue";
import { ExportApplications } from "./reviewer/ExportApplications";
import { ReviewerTable } from "./reviewer/ReviewerTable";
import { ReviewerLoadingStatus } from "./reviewer/ReviewerLoadingStatus";
import {
  ReviewerFilters,
  ReviewerWorkspace,
  reviewerFilterGroup as group,
  reviewerFilterSelect as filterSelect,
  reviewerOutlineControl,
} from "./reviewer/ReviewerWorkspace";
import {
  APPLICATION_STAGE_LABELS,
  DEFAULT_FIXTURE_REVIEWER_ID,
  describeReviewerError,
  getDefaultReviewerFixtureAdapter,
  getReviewerDepartmentNames,
  recruitmentReviewers,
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
  "ui-focus mt-1 block h-10 w-full rounded-full border border-[var(--recruitment-border)] bg-white px-3 text-base font-normal leading-relaxed text-muted-foreground shadow-none";

export interface ApplicantsPageClientProps {
  adapter?: Pick<RecruitmentAdapter, "listReviewerApplications"> & Partial<Pick<RecruitmentAdapter, "transitionApplication">>;
  loadPage?: (query: ReviewQueueQuery) => Promise<ReviewQueuePage>;
  reviewerId?: ReviewerId;
  initialReviewerId?: ReviewerId;
  initialPostingId?: PostingId;
  showReviewerSwitcher?: boolean;
  reviewers?: readonly ReviewerProfile[];
}

export default function ApplicantsPageClient({
  adapter,
  loadPage,
  reviewerId,
  initialReviewerId,
  initialPostingId,
  showReviewerSwitcher = false,
  reviewers = recruitmentReviewers,
}: ApplicantsPageClientProps) {
  const resolvedAdapter = useMemo(
    () => loadPage ? null : adapter ?? getDefaultReviewerFixtureAdapter(),
    [adapter, loadPage],
  );

  const live = Boolean(loadPage);
  const [activeReviewerId, setActiveReviewerId] = useState<ReviewerId>(
    reviewerId ??
      initialReviewerId ??
      reviewers[0]?.id ??
      DEFAULT_FIXTURE_REVIEWER_ID,
  );
  const [draft, setDraft] = useState<typeof emptyFilters>(() => ({
    ...emptyFilters,
    posting: initialPostingId ?? "all",
  }));
  const [filters, setFilters] = useState(draft);
  const [oldestFirst, setOldestFirst] = useState(true);
  const serverSort = live && !oldestFirst ? "newest" : "oldest";
  const [reloadNonce, setReloadNonce] = useState(0);
  const [page, setPage] = useState(1);
  const [pageInfo, setPageInfo] = useState<Omit<ReviewQueuePage, "rows" | "postings"> | null>(null);

  const [results, setResults] = useState<readonly ReviewerApplicationView[]>(
    [],
  );
  const [liveDepartments, setLiveDepartments] = useState(new Map<DepartmentId, string>());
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
        if (loadPage) {
          const years = filters.years.map((year) => memberYear(year).toLowerCase());
          if (years.includes("4")) years.push("5+");
          const result = await loadPage({
            departmentId: filters.department === "all" ? undefined : filters.department,
            postingId: filters.posting === "all" ? undefined : filters.posting,
            stage: filters.stage === "all" ? undefined : filters.stage,
            search: filters.search.trim(),
            program: filters.program.trim(),
            years,
            hasResume: filters.hasResume,
            page,
            sort: serverSort,
          });
          if (!active) return;
          const { rows, postings, ...info } = result;
          setResults(rows);
          setPageInfo(info);
          setLiveDepartments(new Map(postings.map(({department}) => [department.id, department.name])));
          setKnownPostings(postings.map(({ id, title, department }) => ({ id, title, departmentId: department.id })));
          setLoadError(null);
          return;
        }
        if (!resolvedAdapter) return;
        const all = await resolvedAdapter.listReviewerApplications({
          reviewerId: activeReviewerId,
          departmentId: filters.department === "all" ? undefined : filters.department,
          search: filters.search.trim() || undefined,
          stages: filters.stage === "all" ? undefined : [filters.stage],
          postingId: filters.posting === "all" ? undefined : filters.posting,
        });
        if (!active) return;
        const scopedPostings = adapter ? [] : getDefaultReviewerFixtureAdapter().listReviewerPostings(activeReviewerId);
        setResults(all);
        setKnownPostings((prev) => {
          const byId = new Map(prev.map((posting) => [posting.id, posting]));
          for (const { posting } of [...scopedPostings, ...all]) {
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
        setKnownPostings([]);
        setLiveDepartments(new Map());
        setPageInfo(null);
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
  }, [adapter, resolvedAdapter, activeReviewerId, filters, reloadNonce, loadPage, page, serverSort]);

  const hasActiveFilters = Boolean(
    filters.search.trim() ||
    filters.program.trim() ||
    filters.years.length ||
    filters.hasResume ||
    filters.stage !== "all" ||
    filters.posting !== "all" ||
    filters.department !== "all",
  );
  const advancedFilterCount =
    Number(filters.years.length > 0) +
    Number(Boolean(filters.program.trim())) +
    Number(filters.hasResume);
  const applications = useMemo(() => {
    if (live) return results;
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
  }, [results, filters, oldestFirst, live]);

  const handleReviewerChange = (nextReviewerId: string) => {
    const nextReviewer = reviewers.find(({ id }) => id === nextReviewerId);
    if (!nextReviewer || nextReviewer.id === activeReviewerId) return;
    setActiveReviewerId(nextReviewer.id);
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
    setPage(1);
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

  const metrics = [
    {
      label: hasActiveFilters ? "Matching applications" : "Total applications",
      value: pageInfo?.total ?? applications.length,
    },
    {
      label: "Interview",
      value: pageInfo?.interview ?? applications.filter(({ application }) =>
        application.stage === ApplicationStage.InterviewScheduled ||
        application.stage === ApplicationStage.Interviewed,
      ).length,
    },
    {
      label: "Accepted",
      value: pageInfo?.accepted ?? applications.filter(({ application }) => application.stage === ApplicationStage.Accepted).length,
    },
  ].map(({ label, value }) => ({ label, value: isLoading || loadError ? "—" : value }));

  return (
    <ReviewerWorkspace
      current="applications"
      title="Applications"
      summaryLabel="Application summary"
      metrics={metrics}
      sidebar={
        <ReviewerFilters
          onApply={() => applyFilters(draft)}
          onReset={handleResetFilters}
          reviewerScope={showReviewerSwitcher && reviewers.length > 1 && !reviewerId && (
            <>
              <label htmlFor="preview-reviewer">Reviewer scope</label>
              <NativeSelect
                id="preview-reviewer"
                containerClassName="mt-1 block"
                className={filterSelect}
                aria-describedby="reviewer-departments"
                value={activeReviewerId}
                onChange={(e) => handleReviewerChange(e.target.value)}
              >
                {reviewers.map((reviewer) => (
                  <option key={reviewer.id} value={reviewer.id}>
                    {reviewer.name}
                  </option>
                ))}
              </NativeSelect>
              <p
                id="reviewer-departments"
                className="text-muted-foreground"
              >
                {departmentNames.join(", ")}
              </p>
            </>
          )}
        >
          <div>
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
          </div>
          <div className="space-y-3">
            <label className="block font-medium">
              Department
              <NativeSelect
                containerClassName="mt-1 block"
                className={filterSelect}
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
                {(live ? [...liveDepartments.keys()] : activeReviewer?.departmentIds)?.map((id, i) => (
                  <option key={id} value={id}>
                    {live ? liveDepartments.get(id) : departmentNames[i]}
                  </option>
                ))}
              </NativeSelect>
            </label>
            <label className="block font-medium">
              Position
              <NativeSelect
                id="postingFilter"
                containerClassName="mt-1 block"
                className={filterSelect + " scroll-mt-32"}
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
              </NativeSelect>
            </label>
            <label className="block font-medium" htmlFor="stageFilter">
              Stage
              <NativeSelect
                id="stageFilter"
                containerClassName="mt-1 block"
                className={filterSelect}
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
              </NativeSelect>
            </label>
          </div>
          <Disclosure
            label={advancedFilterCount ? `More filters (${advancedFilterCount})` : "More filters"}
            className={group}
            summaryClassName="min-h-8 text-sm font-medium text-secondary"
            indicatorClassName="size-4"
          >
            <div className="space-y-4 pt-2">
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">Year of study</legend>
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
              </fieldset>
              <div>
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
          </Disclosure>
        </ReviewerFilters>
      }
      actions={
        <>
        {live && !isLoading && !loadError && (
          <ExportApplications userId={activeReviewerId}
            rows={APPLICATION_STAGES.flatMap(stage => applications.filter(row => row.application.stage === stage))}
            onFailure={() => {
              setResults([]);
              setKnownPostings([]);
              setLiveDepartments(new Map());
              setLoadError("Export failed. Reload the list and check your department access.");
            }}
          />
        )}
        <NativeSelect
          aria-label="Sort by submission date"
          value={oldestFirst ? "oldest" : "newest"}
          onChange={(e) => {
            setOldestFirst(e.target.value === "oldest");
            if (live) {
              setPage(1);
              setIsLoading(true);
            }
          }}
          className={`${reviewerOutlineControl} ps-5`}
        >
          <option value="oldest">Oldest first</option>
          <option value="newest">Newest first</option>
        </NativeSelect>
        </>
      }
    >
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

      {isLoading ? (
        <ReviewerLoadingStatus className="justify-center p-8">
          Loading applications...
        </ReviewerLoadingStatus>
      ) : applications.length === 0 ? (
        <div
          role="status"
          className="space-y-3 p-8 text-center text-sm text-muted-foreground"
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
        APPLICATION_STAGES.map((stage) => {
          const stageApplications = applications.filter(
            (view) => view.application.stage === stage,
          );
          if (!stageApplications.length) return null;
          return (
            <ReviewerTable
              key={stage}
              stage={stage}
              rows={stageApplications}
              adapter={resolvedAdapter ?? {}}
              reviewerId={activeReviewerId}
              onChanged={handleRetry}
            />
          );
        })
      )}
      {!isLoading && !loadError && pageInfo && pageInfo.pages > 1 && (
        <nav aria-label="Application pages" className="flex flex-wrap items-center justify-center gap-4">
          <PillButton compact type="button" disabled={pageInfo.page === 1}
            onClick={() => { setPage(pageInfo.page - 1); setIsLoading(true); }}>
            Previous page
          </PillButton>
          <span role="status">Page {pageInfo.page} of {pageInfo.pages}</span>
          <PillButton compact type="button" disabled={pageInfo.page === pageInfo.pages}
            onClick={() => { setPage(pageInfo.page + 1); setIsLoading(true); }}>
            Next page
          </PillButton>
        </nav>
      )}
    </ReviewerWorkspace>
  );
}
