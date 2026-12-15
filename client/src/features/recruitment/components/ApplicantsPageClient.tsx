"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button, Input } from "@/shared/ui";
import {
  recruitmentTheme,
  recruitmentTypography,
} from "@/features/recruitment/components/recruitment-theme";
import { recruitmentFixtureSeed } from "@/features/recruitment/adapters";
import {
  APPLICATION_STAGES,
  ApplicationStage,
  type PostingId,
  type RecruitmentAdapter,
  type ReviewerApplicationView,
  type ReviewerId,
  type ReviewerProfile,
} from "@/features/recruitment/types";
import { StageBadge } from "@/features/recruitment/components/reviewer/StageBadge";
import {
  APPLICATION_STAGE_LABELS,
  DEFAULT_FIXTURE_REVIEWER_ID,
  describeReviewerError,
  formatReviewerDateTime,
  getDefaultReviewerFixtureAdapter,
  getReviewerDepartmentNames,
} from "@/features/recruitment/components/reviewer/reviewer-utils";

export interface ApplicantsPageClientProps {
  adapter?: RecruitmentAdapter;
  reviewerId?: ReviewerId;
  initialReviewerId?: ReviewerId;
  reviewers?: readonly ReviewerProfile[];
}

export default function ApplicantsPageClient({
  adapter,
  reviewerId,
  initialReviewerId,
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
  const [searchInput, setSearchInput] = useState("");
  const [stageInput, setStageInput] = useState<ApplicationStage | "all">("all");
  const [postingInput, setPostingInput] = useState<PostingId | "all">("all");

  const [appliedSearch, setAppliedSearch] = useState("");
  const [appliedStage, setAppliedStage] = useState<ApplicationStage | "all">(
    "all",
  );
  const [appliedPostingId, setAppliedPostingId] = useState<PostingId | "all">(
    "all",
  );
  const [reloadNonce, setReloadNonce] = useState(0);

  const [applications, setApplications] = useState<
    readonly ReviewerApplicationView[]
  >([]);
  const [knownPostings, setKnownPostings] = useState<
    readonly { id: PostingId; title: string }[]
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
          search: appliedSearch.trim() || undefined,
          stages: appliedStage === "all" ? undefined : [appliedStage],
          postingId: appliedPostingId === "all" ? undefined : appliedPostingId,
        });

        if (!active) {
          return;
        }
        setApplications(results);
        setKnownPostings((prev) => {
          const byId = new Map<PostingId, string>(
            prev.map((posting) => [posting.id, posting.title]),
          );
          for (const view of results) {
            byId.set(view.posting.id, view.posting.title);
          }
          return Array.from(byId.entries()).map(([id, title]) => ({
            id,
            title,
          }));
        });
        setLoadError(null);
      } catch (error) {
        if (!active) {
          return;
        }
        setApplications([]);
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
  }, [
    resolvedAdapter,
    activeReviewerId,
    appliedSearch,
    appliedStage,
    appliedPostingId,
    reloadNonce,
  ]);

  const hasActiveFilters =
    Boolean(appliedSearch.trim()) ||
    appliedStage !== "all" ||
    appliedPostingId !== "all";

  const handleReviewerChange = (nextReviewerId: ReviewerId) => {
    if (nextReviewerId === activeReviewerId) {
      return;
    }
    setActiveReviewerId(nextReviewerId);
    setKnownPostings([]);
    setPostingInput("all");
    setAppliedPostingId("all");
    setIsLoading(true);
    setLoadError(null);
  };

  const handleApplyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    const unchanged =
      searchInput === appliedSearch &&
      stageInput === appliedStage &&
      postingInput === appliedPostingId;
    if (unchanged && !loadError) {
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    setAppliedSearch(searchInput);
    setAppliedStage(stageInput);
    setAppliedPostingId(postingInput);
    setReloadNonce((n) => n + 1);
  };

  const handleResetFilters = () => {
    const alreadyReset =
      appliedSearch === "" &&
      appliedStage === "all" &&
      appliedPostingId === "all";
    setSearchInput("");
    setStageInput("all");
    setPostingInput("all");
    if (alreadyReset && !loadError) {
      return;
    }
    setIsLoading(true);
    setLoadError(null);
    setAppliedSearch("");
    setAppliedStage("all");
    setAppliedPostingId("all");
    setReloadNonce((n) => n + 1);
  };

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadNonce((n) => n + 1);
  };

  return (
    <div
      style={recruitmentTheme}
      className={`${recruitmentTypography} mx-auto grid max-w-[1440px] grid-cols-1 lg:grid-cols-[351px_minmax(0,1fr)]`}
    >
      <div className="min-w-0 px-5 pt-8 lg:col-start-2 lg:px-[68px] lg:pt-[70px]">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center rounded-full bg-[var(--accent)] px-3 py-1 text-xs font-medium text-[var(--accent-foreground)]">
              Reviewer queue · Fixture data
            </span>
            <h1 className="text-[32px] font-medium text-[var(--recruitment-ink)]">
              Applicants Dashboard
            </h1>
            <p className="text-sm text-[var(--muted-foreground)]">
              {activeReviewer ? (
                <>
                  Reviewing as{" "}
                  <span className="font-semibold text-gray-900">
                    {activeReviewer.name}
                  </span>{" "}
                  — Department scope:{" "}
                  <span className="font-semibold text-gray-900">
                    {departmentNames.join(", ")}
                  </span>
                </>
              ) : (
                "Department-scoped reviewer queue"
              )}
            </p>
          </div>

          {reviewers.length > 1 && !reviewerId && (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="reviewerScopeSelect"
                className="text-xs font-medium text-[var(--muted-foreground)]"
              >
                Preview reviewer scope
              </label>
              <select
                id="reviewerScopeSelect"
                value={activeReviewerId}
                onChange={(e) =>
                  handleReviewerChange(e.target.value as ReviewerId)
                }
                className="rounded-full border border-[var(--recruitment-border)] bg-white px-3 py-2 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-[var(--secondary)]"
              >
                {reviewers.map((reviewer) => (
                  <option key={reviewer.id} value={reviewer.id}>
                    {reviewer.name} (
                    {getReviewerDepartmentNames(reviewer).join(", ")})
                  </option>
                ))}
              </select>
            </div>
          )}
        </header>
        <section
          className="relative mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-8"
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
              className="min-h-[167px] rounded-[10px] border border-[var(--border)] bg-white p-5"
            >
              <div className="flex items-center gap-4 text-[17px]">
                <Image
                  src="/recruitment/application.svg"
                  width={25.5352}
                  height={22.1305}
                  alt=""
                />
                <span>{label}</span>
              </div>
              <p
                className={`mt-8 text-[45px] leading-none ${index === 1 ? "text-[var(--recruitment-teal)]" : "text-[var(--recruitment-blue)]"}`}
              >
                {isLoading || loadError ? "—" : count}
              </p>
            </div>
          ))}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 -right-8 hidden h-[157px] w-[149px] rotate-20 overflow-hidden rounded-full xl:block"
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

      {/* Filters */}
      <form
        onSubmit={handleApplyFilters}
        className="row-start-2 mx-5 my-8 flex flex-col gap-5 rounded-xl bg-[var(--recruitment-surface)] p-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:m-0 lg:rounded-none lg:p-8"
      >
        <h2 className="border-b border-[var(--recruitment-rule)] pb-4 text-2xl font-medium">
          Filter by
        </h2>
        <div>
          <label
            htmlFor="reviewerSearch"
            className="block text-sm font-medium text-gray-700"
          >
            Search candidate or posting
          </label>
          <Input
            id="reviewerSearch"
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Filter by candidate name, email, or posting..."
            className="mt-1 block w-full rounded-full border border-[var(--recruitment-border)] bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-[var(--secondary)]"
          />
        </div>

        <div>
          <label
            htmlFor="stageFilter"
            className="block text-sm font-medium text-gray-700"
          >
            Stage
          </label>
          <select
            id="stageFilter"
            value={stageInput}
            onChange={(e) =>
              setStageInput(e.target.value as ApplicationStage | "all")
            }
            className="mt-1 block w-full rounded-full border border-[var(--recruitment-border)] bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-[var(--secondary)]"
          >
            <option value="all">All stages</option>
            {APPLICATION_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {APPLICATION_STAGE_LABELS[stage]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="postingFilter"
            className="block text-sm font-medium text-gray-700"
          >
            Posting
          </label>
          <select
            id="postingFilter"
            value={postingInput}
            onChange={(e) =>
              setPostingInput(e.target.value as PostingId | "all")
            }
            className="mt-1 block w-full rounded-full border border-[var(--recruitment-border)] bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-[var(--secondary)]"
          >
            <option value="all">All postings</option>
            {knownPostings.map((posting) => (
              <option key={posting.id} value={posting.id}>
                {posting.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-3 border-t border-[var(--recruitment-rule)] pt-5">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-lg border border-[var(--border)] bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-[var(--muted)]"
            >
              Reset filters
            </button>
          )}
          <Button
            type="submit"
            variant="outline"
            size="lg"
            className="h-auto justify-between rounded-full bg-[var(--brand-lilac)]/30 py-1 pl-4 pr-1 text-base text-[var(--recruitment-ink)]"
          >
            Apply filters
            <Image
              src="/recruitment/filter-arrow.svg"
              width={30}
              height={30}
              alt=""
            />
          </Button>
        </div>
      </form>

      <div className="min-w-0 space-y-6 px-5 pb-14 lg:col-start-2 lg:px-[68px] lg:pt-[70px]">
        <h2 className="text-[32px] font-medium">Applications</h2>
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
        <div className="overflow-hidden rounded-[10px] border border-[var(--border)] bg-white">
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
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[var(--border)] text-left text-sm">
                <thead className="bg-[var(--recruitment-surface)] text-sm font-medium text-[var(--recruitment-ink)]">
                  <tr>
                    <th className="px-4 py-3">Candidate</th>
                    <th className="px-4 py-3">Posting &amp; Department</th>
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3">Notes</th>
                    <th className="px-4 py-3">Updated</th>
                    <th className="px-4 py-3">Full application</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] bg-white">
                  {applications.map((view) => {
                    const detailHref = `/applicants/${encodeURIComponent(view.application.id)}?reviewer=${encodeURIComponent(activeReviewerId)}`;
                    return (
                      <tr
                        key={view.application.id}
                        className="transition hover:bg-[var(--muted)]"
                      >
                        <td className="px-4 py-3">
                          <Link
                            href={detailHref}
                            className="font-semibold text-[var(--secondary)] hover:underline"
                          >
                            {view.candidate.name}
                          </Link>
                          <div className="text-xs text-[var(--muted-foreground)]">
                            {view.candidate.email}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-gray-900">
                            {view.posting.title}
                          </div>
                          <div className="text-xs text-[var(--muted-foreground)]">
                            {view.posting.department.name}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <StageBadge stage={view.application.stage} />
                        </td>
                        <td className="px-4 py-3 text-gray-700">
                          {view.notes.length}
                        </td>
                        <td className="px-4 py-3 text-xs text-[var(--muted-foreground)]">
                          {formatReviewerDateTime(view.application.updatedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={detailHref}
                            aria-label={`View application for ${view.candidate.name}`}
                            className="ui-focus inline-flex min-w-[100px] items-center justify-between gap-3 rounded-full border border-[var(--border)] bg-[var(--brand-lilac)]/30 py-1 pl-3 pr-1"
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
          )}
        </div>
      </div>
    </div>
  );
}
