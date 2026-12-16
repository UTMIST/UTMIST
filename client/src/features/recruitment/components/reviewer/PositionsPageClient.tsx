"use client";

import "./reviewer-workspace.css";

import { ReviewerWorkspaceNav } from "./ReviewerWorkspaceNav";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, Input, NativeSelect, Textarea } from "@/shared/ui";
import type { ReviewerPosting } from "@/features/recruitment/adapters";
import { candidatePreviewSeed } from "../candidate/video-editor-fixture";
import { PostingStatus, type DepartmentId, type ReviewerId } from "@/features/recruitment/types";
import { recruitmentTheme, reviewerNavOffset } from "../recruitment-theme";
import { formatDisplayDate } from "../candidate/candidate-form-utils";
import {
  DEFAULT_FIXTURE_REVIEWER_ID,
  DEFAULT_REVIEWER_PREVIEW_NOW,
  describeReviewerError,
  getDefaultReviewerFixtureAdapter,
  recruitmentReviewers,
} from "./reviewer-utils";

const groups = ["Open", "Scheduled to close", "Closed"] as const;
type PositionGroup = (typeof groups)[number];
const day = 24 * 60 * 60 * 1000;
const now = Date.parse(DEFAULT_REVIEWER_PREVIEW_NOW);
const emptyFilters = {
  department: "",
  position: "",
  groups: [] as PositionGroup[],
  applicants: [] as boolean[],
  window: "",
};
const control = "border-[var(--recruitment-border)]";
const borderedGroup = "space-y-2 border-t border-[var(--recruitment-rule)] pt-4";
const minimumDate = DEFAULT_REVIEWER_PREVIEW_NOW.slice(0, 10);

function groupFor({ posting }: ReviewerPosting): PositionGroup {
  const closesAt = Date.parse(posting.closesAt);
  if (posting.status !== PostingStatus.Open || closesAt <= now) return "Closed";
  return closesAt - now <= 30 * day ? "Scheduled to close" : "Open";
}

function toggle<Value>(values: Value[], value: Value) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function closeTimestamp(date: string) {
  return date + "T23:59:59.999Z";
}

export default function PositionsPageClient() {
  const adapter = getDefaultReviewerFixtureAdapter();
  const [reviewerId, setReviewerId] = useState<ReviewerId>(DEFAULT_FIXTURE_REVIEWER_ID);
  const [positions, setPositions] = useState(() => adapter.listReviewerPostings(reviewerId));
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [closingFirst, setClosingFirst] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState("");
  const reviewer = recruitmentReviewers.find(({ id }) => id === reviewerId);
  const departments = candidatePreviewSeed.departments.filter(({ id }) => reviewer?.departmentIds.includes(id));

  const filtered = positions.filter(({ posting, applicantCount }) =>
    (!filters.department || posting.department.id === filters.department) &&
    (!filters.position || posting.id === filters.position) &&
    (!filters.groups.length || filters.groups.includes(groupFor({ posting, applicantCount }))) &&
    (!filters.applicants.length || filters.applicants.includes(applicantCount > 0)) &&
    (!filters.window || (Date.parse(posting.closesAt) > now && Date.parse(posting.closesAt) - now <= Number(filters.window) * day)),
  ).sort((left, right) => {
    const difference = Date.parse(left.posting.closesAt) - Date.parse(right.posting.closesAt);
    return closingFirst ? difference : -difference;
  });
  const scheduled = filtered.filter((position) => groupFor(position) === "Scheduled to close").length;
  const total = filtered.reduce((count, position) => count + position.applicantCount, 0);

  function clearFilters() {
    setDraft(emptyFilters);
    setFilters(emptyFilters);
  }

  function updatePositions(update: () => void) {
    try {
      update();
      setPositions(adapter.listReviewerPostings(reviewerId));
      setError("");
    } catch (cause) {
      setError(describeReviewerError(cause).message);
    }
  }

  function createPosition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    updatePositions(() => {
      adapter.createReviewerPosting(reviewerId, {
        departmentId: String(fields.get("department")) as DepartmentId,
        title: String(fields.get("title")),
        description: String(fields.get("description")),
        closesAt: closeTimestamp(String(fields.get("closesAt"))),
      });
      setShowCreate(false);
      clearFilters();
    });
  }

  return (
    <main style={recruitmentTheme} data-ui-tone="light"
      className={"reviewer-workspace mx-auto grid max-w-[1440px] gap-8 px-5 py-8 font-eigen-body sm:px-8 lg:grid-cols-[minmax(240px,24.375%)_minmax(0,1fr)] lg:items-start lg:px-10 lg:py-12 " + reviewerNavOffset}>
      <ReviewerWorkspaceNav current="positions" className="justify-self-start lg:col-start-2 lg:row-start-1" />
      <form aria-labelledby="position-filters-title" className="space-y-4 rounded-2xl bg-[var(--recruitment-surface)] p-5 sm:p-6 lg:col-start-1 lg:row-span-2 lg:row-start-1"
        onSubmit={(event) => { event.preventDefault(); setFilters(draft); }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="position-filters-title" className="reviewer-card-heading">Filter by</h2>
          <button type="button" onClick={clearFilters} className="ui-focus text-sm font-medium text-secondary hover:underline">Clear all</button>
        </div>
        <div className={borderedGroup}>
          <h3>Department and position</h3>
          <label className="block">
            Department
            <NativeSelect containerClassName="mt-1 block" className={control} value={draft.department}
              onChange={(event) => setDraft({ ...draft, department: event.target.value, position: "" })}>
              <option value="">Any department</option>
              {departments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </NativeSelect>
          </label>
          <label className="block">
            Position
            <NativeSelect containerClassName="mt-1 block" className={control} value={draft.position}
              onChange={(event) => setDraft({ ...draft, position: event.target.value })}>
              <option value="">Any position</option>
              {positions.filter(({ posting }) => !draft.department || posting.department.id === draft.department)
                .map(({ posting }) => <option key={posting.id} value={posting.id}>{posting.title}</option>)}
            </NativeSelect>
          </label>
        </div>
        <fieldset className={borderedGroup}>
          <legend className="font-semibold">Application status</legend>
          {groups.map((group) => (
            <label key={group} className="flex items-center gap-2">
              <input type="checkbox" className="accent-secondary" checked={draft.groups.includes(group)}
                onChange={() => setDraft({ ...draft, groups: toggle(draft.groups, group) })} />
              {group}
            </label>
          ))}
        </fieldset>
        <fieldset className={borderedGroup}>
          <legend className="font-semibold">Applicants</legend>
          {[true, false].map((hasApplicants) => (
            <label key={String(hasApplicants)} className="flex items-center gap-2">
              <input type="checkbox" className="accent-secondary" checked={draft.applicants.includes(hasApplicants)}
                onChange={() => setDraft({ ...draft, applicants: toggle(draft.applicants, hasApplicants) })} />
              {hasApplicants ? "Has applicants" : "No applicants yet"}
            </label>
          ))}
        </fieldset>
        <label className={"block " + borderedGroup}>
          Closes within
          <NativeSelect containerClassName="mt-1 block" className={control} value={draft.window}
            onChange={(event) => setDraft({ ...draft, window: event.target.value })}>
            <option value="">Any time</option>
            <option value="7">7 days</option>
            <option value="30">30 days</option>
            <option value="90">90 days</option>
          </NativeSelect>
        </label>
        <Button type="submit" variant="outline" className="w-full justify-between rounded-full">
          Apply filters <Image src="/recruitment/filter-arrow.svg" width={30} height={30} alt="" />
        </Button>
        <label className={"block " + borderedGroup}>
          Reviewer scope
          <NativeSelect containerClassName="mt-1 block" className={control} value={reviewerId}
            onChange={(event) => {
              const nextReviewer = event.target.value as ReviewerId;
              setReviewerId(nextReviewer);
              setPositions(adapter.listReviewerPostings(nextReviewer));
              clearFilters();
              setError("");
              setShowCreate(false);
            }}>
            {recruitmentReviewers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </NativeSelect>
        </label>
      </form>

      <div className="min-w-0 space-y-8 lg:col-start-2 lg:row-start-2">
        <section aria-label="Position summary" className="relative grid grid-cols-3 gap-2 sm:gap-4 xl:pb-16">
          {[
            ["Total applicants", total],
            ["Open positions", filtered.filter((position) => groupFor(position) !== "Closed").length],
            ["Scheduled to close", scheduled],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-border bg-white p-3 sm:p-5">
              <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Image src="/recruitment/application.svg" width={18} height={16} alt="" className="hidden sm:block" />
                {label}
              </p>
              <p className="mt-3 text-3xl font-medium tracking-tight text-secondary tabular-nums">{value}</p>
            </div>
          ))}
          <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 hidden size-28 overflow-hidden rounded-full xl:block">
            <Image src="/recruitment/misty-moon.png" width={3225} height={2306} alt=""
              className="absolute left-[-320.74%] top-[-120.81%] h-[278.08%] w-[408.43%] max-w-none" />
          </div>
        </section>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="ui-section-heading mr-auto">Job openings</h1>
          <Button type="button" variant="outline" className="rounded-full" aria-expanded={showCreate} aria-controls="new-position"
            onClick={() => { setError(""); setShowCreate(!showCreate); }}>
            {showCreate ? "Cancel new position" : "New position"}
            {!showCreate && (
              <span className="grid size-7 place-items-center rounded-full bg-[var(--recruitment-action)]">
                <Image src="/recruitment/position-add.svg" width={12} height={12} alt="" />
              </span>
            )}
          </Button>
          <NativeSelect aria-label="Sort by close date" value={closingFirst ? "soonest" : "latest"}
            className="bg-[var(--recruitment-surface)] text-sm"
            onChange={(event) => setClosingFirst(event.target.value === "soonest")}>
            <option value="soonest">Closing soonest</option>
            <option value="latest">Closing latest</option>
          </NativeSelect>
        </div>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
        <div id="new-position" hidden={!showCreate}>
          {showCreate && (
            <form onSubmit={createPosition} className="space-y-4 rounded-xl border border-border p-5">
              <h2 className="reviewer-card-heading">New position</h2>
              <label className="block">Title<Input name="title" required /></label>
              <label className="block">
                Department
                <NativeSelect name="department" required containerClassName="block">
                  {departments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </NativeSelect>
              </label>
              <label className="block">Description<Textarea name="description" required /></label>
              <label className="block">Close date<Input name="closesAt" type="date" min={minimumDate} required /></label>
              <Button type="submit">Create position</Button>
            </form>
          )}
        </div>
        {!filtered.length && <p role="status" className="ui-section-copy">No positions match your filters.</p>}
        {groups.map((group, index) => {
          const rows = filtered.filter((position) => groupFor(position) === group);
          if (!rows.length) return null;

          return (
            <section key={group} aria-labelledby={"positions-group-" + index} className="space-y-3">
              <h2 id={"positions-group-" + index} className="reviewer-card-heading flex items-center gap-3">
                {group}<span className="rounded-full bg-[var(--accent)] px-2.5 py-1 text-sm font-medium text-secondary">{rows.length}</span>
              </h2>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table aria-label={group + " positions"} className="w-full min-w-[40rem] text-left">
                  <thead className="bg-[var(--recruitment-surface)] text-sm">
                    <tr className="[&_th]:px-3 [&_th]:py-2 [&_th]:font-medium">
                      <th scope="col">Position</th>
                      <th scope="col">Applicants</th>
                      <th scope="col">Applications open</th>
                      <th scope="col">Close date</th>
                      <th scope="col">Review</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map(({ posting, applicantCount }) => {
                      const open = group !== "Closed";
                      const icon = group === "Closed" ? "position-calendar-closed" :
                        group === "Scheduled to close" ? "position-calendar-scheduled" : "position-calendar";
                      function update(update: Parameters<typeof adapter.updateReviewerPosting>[2]) {
                        updatePositions(() => adapter.updateReviewerPosting(reviewerId, posting.id, update));
                      }
                      return (
                        <tr key={posting.id} className="[&_td]:px-3 [&_td]:py-2">
                          <td>
                            <p className="font-medium">{posting.title}</p>
                            <p className="text-sm text-muted-foreground">{posting.department.name} · Posted {formatDisplayDate(posting.opensAt)}</p>
                          </td>
                          <td className="tabular-nums text-secondary">{applicantCount}</td>
                          <td>
                            <button type="button" role="switch" aria-checked={open} aria-label={"Applications open for " + posting.title}
                              onClick={() => update({ status: open ? PostingStatus.Closed : PostingStatus.Open })}
                              className="ui-focus flex items-center gap-2 rounded-full text-sm">
                              <Image src={open ? "/recruitment/position-open.svg" : "/recruitment/position-closed.svg"} width={44} height={24} alt="" />
                              {open ? "Open" : "Closed"}
                            </button>
                          </td>
                          <td>
                            <div className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-3">
                              <Image src={"/recruitment/" + icon + ".svg"} width={16} height={16} alt="" />
                              <input type="date" aria-label={"Close date for " + posting.title}
                                value={posting.closesAt.slice(0, 10)} min={minimumDate}
                                onChange={(event) => update({ closesAt: closeTimestamp(event.target.value) })}
                                className="ui-focus min-w-0 bg-transparent py-2 text-sm" />
                            </div>
                          </td>
                          <td>
                            <Button asChild variant="outline" size="sm" className="rounded-full">
                              <Link href={"/applicants?" + new URLSearchParams({
                                reviewer: reviewerId, posting: posting.id,
                              })} aria-label={"View applicants for " + posting.title}>
                                View <Image src="/recruitment/view-arrow.svg" width={24} height={24} alt="" />
                              </Link>
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
