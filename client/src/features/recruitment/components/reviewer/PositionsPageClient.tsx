"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Button, Input, NativeSelect, Textarea } from "@/shared/ui";
import type { ReviewerPosting } from "@/features/recruitment/adapters";
import { candidatePreviewSeed } from "../candidate/video-editor-fixture";
import { PostingStatus, type DepartmentId, type ReviewerId, type ReviewerProfile } from "@/features/recruitment/types";
import {
  ReviewerFilters,
  ReviewerWorkspace,
  reviewerFilterGroup as borderedGroup,
  reviewerFilterSelect as control,
} from "./ReviewerWorkspace";
import { ReviewerTableGroup, ReviewerTableLink } from "./ReviewerTableGroup";
import { formatDisplayDate } from "../candidate/candidate-form-utils";
import {
  DEFAULT_REVIEWER_PREVIEW_NOW,
  describeReviewerError,
  getDefaultReviewerFixtureAdapter,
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

interface PositionsPageClientProps {
  reviewers: readonly ReviewerProfile[];
  initialReviewerId: ReviewerId;
  editableDepartmentIds: readonly DepartmentId[];
}

export default function PositionsPageClient({
  reviewers,
  initialReviewerId,
  editableDepartmentIds,
}: PositionsPageClientProps) {
  const adapter = getDefaultReviewerFixtureAdapter();
  const [reviewerId, setReviewerId] = useState(initialReviewerId);
  const [positions, setPositions] = useState(() => adapter.listReviewerPostings(reviewerId));
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [closingFirst, setClosingFirst] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState("");
  const reviewer = reviewers.find(({ id }) => id === reviewerId);
  const departments = candidatePreviewSeed.departments.filter(({ id }) => reviewer?.departmentIds.includes(id));
  const editableDepartments = departments.filter(({ id }) => editableDepartmentIds.includes(id));
  const canCreate = editableDepartments.length > 0;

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
    const department = editableDepartments.find(({ id }) => id === fields.get("department"));
    if (!department) return;
    updatePositions(() => {
      adapter.createReviewerPosting(reviewerId, {
        departmentId: department.id,
        title: String(fields.get("title")),
        description: String(fields.get("description")),
        closesAt: closeTimestamp(String(fields.get("closesAt"))),
      });
      setShowCreate(false);
      clearFilters();
    });
  }

  return (
    <ReviewerWorkspace
      current="positions"
      title="Job openings"
      summaryLabel="Position summary"
      metrics={[
        { label: "Total applicants", value: total },
        { label: "Open positions", value: filtered.filter((position) => groupFor(position) !== "Closed").length },
        { label: "Scheduled to close", value: scheduled },
      ]}
      sidebar={
        <ReviewerFilters
          onApply={() => setFilters(draft)}
          onReset={clearFilters}
          reviewerScope={
            <>
              <label htmlFor="position-reviewer">Reviewer scope</label>
              <NativeSelect id="position-reviewer" aria-describedby="position-scope-departments" containerClassName="mt-1 block" className={control} value={reviewerId}
                onChange={(event) => {
                  const nextReviewer = reviewers.find(({ id }) => id === event.target.value);
                  if (!nextReviewer) return;
                  setReviewerId(nextReviewer.id);
                  setPositions(adapter.listReviewerPostings(nextReviewer.id));
                  clearFilters();
                  setError("");
                  setShowCreate(false);
                }}>
                {reviewers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </NativeSelect>
              <p id="position-scope-departments" className="text-muted-foreground">
                {departments.map(({ name }) => name).join(", ")}
              </p>
            </>
          }
        >
          <div className={borderedGroup}>
            <h3>Department and position</h3>
            <label className="block font-medium">
              Department
              <NativeSelect containerClassName="mt-1 block" className={control} value={draft.department}
                onChange={(event) => setDraft({ ...draft, department: event.target.value, position: "" })}>
                <option value="">Any department</option>
                {departments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </NativeSelect>
            </label>
            <label className="block font-medium">
              Position
              <NativeSelect containerClassName="mt-1 block" className={control} value={draft.position}
                onChange={(event) => setDraft({ ...draft, position: event.target.value })}>
                <option value="">Any position</option>
                {positions.filter(({ posting }) => !draft.department || posting.department.id === draft.department)
                  .map(({ posting }) => <option key={posting.id} value={posting.id}>{posting.title}</option>)}
              </NativeSelect>
            </label>
          </div>
          <div role="group" aria-labelledby="position-status-filter" className={borderedGroup}>
            <h3 id="position-status-filter">Application status</h3>
            {groups.map((group) => (
              <label key={group} className="flex items-center gap-2.5 leading-[22px]">
                <input type="checkbox" className="size-[18px] accent-[var(--recruitment-blue)]" checked={draft.groups.includes(group)}
                  onChange={() => setDraft({ ...draft, groups: toggle(draft.groups, group) })} />
                {group}
              </label>
            ))}
          </div>
          <div role="group" aria-labelledby="position-applicant-filter" className={borderedGroup}>
            <h3 id="position-applicant-filter">Applicants</h3>
            {[true, false].map((hasApplicants) => (
              <label key={String(hasApplicants)} className="flex items-center gap-2.5 leading-[22px]">
                <input type="checkbox" className="size-[18px] accent-[var(--recruitment-blue)]" checked={draft.applicants.includes(hasApplicants)}
                  onChange={() => setDraft({ ...draft, applicants: toggle(draft.applicants, hasApplicants) })} />
                {hasApplicants ? "Has applicants" : "No applicants yet"}
              </label>
            ))}
          </div>
          <label className={"block font-medium " + borderedGroup}>
            Closes within
            <NativeSelect containerClassName="mt-1 block" className={control} value={draft.window}
              onChange={(event) => setDraft({ ...draft, window: event.target.value })}>
              <option value="">Any time</option>
              <option value="7">7 days</option>
              <option value="30">30 days</option>
              <option value="90">90 days</option>
            </NativeSelect>
          </label>
        </ReviewerFilters>
      }
      actions={
        <>
          <Button type="button" variant="outline" className="rounded-full" disabled={!canCreate} aria-expanded={canCreate && showCreate} aria-controls="new-position"
            onClick={() => { setError(""); setShowCreate(!showCreate); }}>
            {showCreate ? "Cancel new position" : "New position"}
            {!showCreate && (
              <span className="grid size-7 place-items-center rounded-full bg-[var(--recruitment-action)]">
                <Image src="/recruitment/position-add.svg" width={12} height={12} alt="" />
              </span>
            )}
          </Button>
          <NativeSelect aria-label="Sort by close date" value={closingFirst ? "soonest" : "latest"}
            className="bg-[var(--recruitment-surface)] ps-5 text-sm font-medium"
            onChange={(event) => setClosingFirst(event.target.value === "soonest")}>
            <option value="soonest">Closing soonest</option>
            <option value="latest">Closing latest</option>
          </NativeSelect>
        </>
      }
    >
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
      <div id="new-position" hidden={!canCreate || !showCreate}>
        {canCreate && showCreate && (
          <form onSubmit={createPosition} className="space-y-4 rounded-xl border border-border p-5">
            <h2 className="reviewer-card-heading">New position</h2>
            <label className="block">Title<Input name="title" required /></label>
            <label className="block">
              Department
              <NativeSelect name="department" required containerClassName="block">
                {editableDepartments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </NativeSelect>
            </label>
            <label className="block">Description<Textarea name="description" required /></label>
            <label className="block">Close date<Input name="closesAt" type="date" min={minimumDate} required /></label>
            <Button type="submit">Create position</Button>
          </form>
        )}
      </div>
      {!filtered.length && <p role="status" className="ui-section-copy">No positions match your filters.</p>}
      {groups.map((group) => {
        const rows = filtered.filter((position) => groupFor(position) === group);
        if (!rows.length) return null;

        return (
          <ReviewerTableGroup key={group} title={group} count={rows.length} itemName="positions" className="min-w-[40rem]">
            <thead>
              <tr>
                <th scope="col">Position</th>
                <th scope="col">Applicants</th>
                <th scope="col">Applications open</th>
                <th scope="col">Close date</th>
                <th scope="col">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {rows.map(({ posting, applicantCount }) => {
                const open = group !== "Closed";
                const canEdit = editableDepartmentIds.includes(posting.department.id);
                const icon = group === "Closed" ? "position-calendar-closed" :
                  group === "Scheduled to close" ? "position-calendar-scheduled" : "position-calendar";
                function update(update: Parameters<typeof adapter.updateReviewerPosting>[2]) {
                  if (!canEdit) return;
                  updatePositions(() => adapter.updateReviewerPosting(reviewerId, posting.id, update));
                }
                return (
                  <tr key={posting.id} className="hover:bg-[var(--muted)]">
                    <td>
                      <p className="font-medium leading-6">{posting.title}</p>
                      <p className="text-sm leading-5 text-muted-foreground">{posting.department.name} · Posted {formatDisplayDate(posting.opensAt)}</p>
                    </td>
                    <td className="leading-5 text-secondary tabular-nums">{applicantCount}</td>
                    <td>
                      <button type="button" role="switch" disabled={!canEdit} aria-checked={open} aria-label={"Applications open for " + posting.title}
                        onClick={() => update({ status: open ? PostingStatus.Closed : PostingStatus.Open })}
                        className="ui-focus flex items-center gap-2 rounded-full text-sm">
                        <Image src={open ? "/recruitment/position-open.svg" : "/recruitment/position-closed.svg"} width={44} height={24} alt="" />
                        {open ? "Open" : "Closed"}
                      </button>
                    </td>
                    <td>
                      <div className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-3">
                        <Image src={"/recruitment/" + icon + ".svg"} width={16} height={16} alt="" />
                        <input type="date" disabled={!canEdit} aria-label={"Close date for " + posting.title}
                          value={posting.closesAt.slice(0, 10)} min={minimumDate}
                          onChange={(event) => update({ closesAt: closeTimestamp(event.target.value) })}
                          className="ui-focus min-w-0 bg-transparent py-2 text-sm" />
                      </div>
                    </td>
                    <td>
                      <ReviewerTableLink
                        href={"/applicants?" + new URLSearchParams({ reviewer: reviewerId, posting: posting.id })}
                        label={"View applicants for " + posting.title}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </ReviewerTableGroup>
        );
      })}
    </ReviewerWorkspace>
  );
}
