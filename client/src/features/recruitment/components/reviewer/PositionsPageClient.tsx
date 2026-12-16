"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";
import { Input, NativeSelect, PillButton, Textarea } from "@/shared/ui";
import type { NewReviewerPosting } from "@/features/recruitment/adapters";
import { candidatePreviewSeed } from "../candidate/video-editor-fixture";
import {
  PostingStatus,
  type DepartmentId,
  type DepartmentSummary,
  type Posting,
  type PostingId,
  type ReviewerId,
  type ReviewerProfile,
} from "@/features/recruitment/types";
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

const groups = ["Open", "Scheduled to close", "Scheduled to open", "Closed"] as const;
type PositionGroup = (typeof groups)[number];
const day = 24 * 60 * 60 * 1000;
const emptyFilters = {
  department: "",
  position: "",
  groups: [] as PositionGroup[],
  applicants: [] as boolean[],
  window: "",
};
const slide = { duration: 0.26, ease: "easeOut" } as const;
const positionField = "block min-w-0 border-[var(--recruitment-border)] bg-white px-4 shadow-none focus-visible:ring-[var(--secondary)] md:text-base";
const positionInput = positionField + " h-11 rounded-full";
const positionLabel = "grid min-w-0 gap-2 text-sm font-medium";

type Position = Pick<Posting, "id" | "title" | "department" | "opensAt" | "closesAt" | "status">;
type Changes = { status: PostingStatus.Open | PostingStatus.Closed } | { closesAt: string; status?: PostingStatus.Closed };
export type PositionRow = { posting: Position; applicantCount: number | null };

function positionGroup(posting: Position, now: number): PositionGroup {
  const closesAt = Date.parse(posting.closesAt);
  if (posting.status !== PostingStatus.Open || closesAt <= now) return "Closed";
  if (Date.parse(posting.opensAt) > now) return "Scheduled to open";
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
  const reviewer = reviewers.find(({ id }) => id === reviewerId);
  const departments = candidatePreviewSeed.departments.filter(({ id }) => reviewer?.departmentIds.includes(id));
  return (
    <PositionsWorkspace
      key={reviewerId}
      now={Date.parse(DEFAULT_REVIEWER_PREVIEW_NOW)}
      positions={positions}
      departments={departments}
      editableDepartmentIds={editableDepartmentIds}
      demo={{ reviewers, reviewerId, select(id) {
        setReviewerId(id);
        setPositions(adapter.listReviewerPostings(id));
      } }}
      onCreate={(fields) => {
        adapter.createReviewerPosting(reviewerId, fields);
        setPositions(adapter.listReviewerPostings(reviewerId));
      }}
      onChange={(id, patch) => {
        adapter.updateReviewerPosting(reviewerId, id, patch);
        setPositions(adapter.listReviewerPostings(reviewerId));
      }}
    />
  );
}

interface WorkspaceProps {
  now: number;
  departments: readonly DepartmentSummary[];
  positions: readonly PositionRow[];
  editableDepartmentIds: readonly DepartmentId[];
  demo?: { reviewers: readonly ReviewerProfile[]; reviewerId: ReviewerId; select: (id: ReviewerId) => void };
  onCreate: (fields: NewReviewerPosting & { summary: string; applicationUrl: string }) => void | Promise<void>;
  onChange: (id: PostingId, patch: Changes) => void | Promise<void>;
}

export function PositionsWorkspace({
  now, departments, positions, editableDepartmentIds, demo, onCreate, onChange,
}: WorkspaceProps) {
  const minimumDate = new Date(now).toISOString().slice(0, 10);
  const groupFor = (row: PositionRow) => positionGroup(row.posting, now);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [closingFirst, setClosingFirst] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [error, setError] = useState("");
  const [lastToggle, setLastToggle] = useState<{ id: PostingId; wasOpen: boolean }>();
  const reduceMotion = useReducedMotion();
  const focusTarget = useRef<PostingId | null>(null);
  const switches = useRef(new Map<PostingId, HTMLButtonElement>());
  const editableDepartments = departments.filter(({ id }) => editableDepartmentIds.includes(id));
  const canCreate = editableDepartments.length > 0;

  const filtered = positions.filter(({ posting, applicantCount }) =>
    (!filters.department || posting.department.id === filters.department) &&
    (!filters.position || posting.id === filters.position) &&
    (!filters.groups.length || filters.groups.includes(groupFor({ posting, applicantCount }))) &&
    (!filters.applicants.length || (applicantCount !== null && filters.applicants.includes(applicantCount > 0))) &&
    (!filters.window || (Date.parse(posting.closesAt) > now && Date.parse(posting.closesAt) - now <= Number(filters.window) * day)),
  ).sort((left, right) => {
    const difference = Date.parse(left.posting.closesAt) - Date.parse(right.posting.closesAt);
    return closingFirst ? difference : -difference;
  });
  const scheduled = filtered.filter((position) => groupFor(position) === "Scheduled to close").length;
  const total = filtered.reduce((count, position) => count + (position.applicantCount ?? 0), 0);

  function clearFilters() {
    setDraft(emptyFilters);
    setFilters(emptyFilters);
  }

  function canEdit(departmentId: DepartmentId) {
    return editableDepartments.some(({ id }) => id === departmentId);
  }

  async function updatePositions(
    departmentId: DepartmentId,
    update: () => void | Promise<void>,
    onSuccess?: () => void,
  ) {
    if (saving || !canEdit(departmentId)) return;
    setError("");
    try {
      const pending = update();
      if (pending) {
        setSaving(true);
        await pending;
      }
      onSuccess?.();
    } catch (cause) {
      setError(!demo && cause instanceof Error ? cause.message : describeReviewerError(cause).message);
    } finally {
      setSaving(false);
    }
  }

  useLayoutEffect(() => {
    if (focusTarget.current === null) return;
    switches.current.get(focusTarget.current)?.focus({ preventScroll: true });
    focusTarget.current = null;
  }, [positions, saving]);

  function togglePosting(posting: Position, open: boolean, control: HTMLButtonElement) {
    const status = open ? PostingStatus.Closed : PostingStatus.Open;
    void updatePositions(posting.department.id, () => onChange(posting.id, { status }), () => {
      setLastToggle({ id: posting.id, wasOpen: open });
      if (document.activeElement === control) focusTarget.current = posting.id;
    });
  }

  function createPosition(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const department = editableDepartments.find(({ id }) => id === fields.get("department"));
    if (!department) return;
    void updatePositions(department.id, () => onCreate({
      departmentId: department.id,
      title: String(fields.get("title")),
      description: String(fields.get("description")),
      summary: String(fields.get("summary") ?? ""),
      applicationUrl: String(fields.get("applicationUrl") ?? ""),
      closesAt: closeTimestamp(String(fields.get("closesAt"))),
    }), () => {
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
        { label: "Total applicants", value: filtered.some((row) => row.applicantCount === null) ? "—" : total },
        { label: "Open positions", value: filtered.filter((position) => ["Open", "Scheduled to close"].includes(groupFor(position))).length },
        { label: "Scheduled to close", value: scheduled },
      ]}
      sidebar={
        <ReviewerFilters
          onApply={() => setFilters(draft)}
          onReset={clearFilters}
          reviewerScope={demo && (
            <>
              <label htmlFor="position-reviewer">Reviewer scope</label>
              <NativeSelect id="position-reviewer" aria-describedby="position-scope-departments" containerClassName="mt-1 block" className={control} value={demo.reviewerId}
                onChange={(event) => {
                  const next = demo.reviewers.find(({ id }) => id === event.target.value);
                  if (next) demo.select(next.id);
                }}>
                {demo.reviewers.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </NativeSelect>
              <p id="position-scope-departments" className="text-muted-foreground">
                {departments.map(({ name }) => name).join(", ")}
              </p>
            </>
          )}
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
          <PillButton
            compact
            type="button"
            icon={showCreate ? null : <Plus />}
            className={showCreate ? "h-10 px-5 py-0" : "h-10 gap-3 py-0 ps-5 pe-3"}
            disabled={!canCreate || saving}
            aria-expanded={canCreate && showCreate}
            aria-controls="new-position"
            onClick={() => { setError(""); setShowCreate(!showCreate); }}>
            {showCreate ? "Cancel new position" : "New position"}
          </PillButton>
          <NativeSelect aria-label="Sort by close date" value={closingFirst ? "soonest" : "latest"}
            className="bg-[var(--recruitment-surface)] ps-5 text-sm font-medium"
            onChange={(event) => setClosingFirst(event.target.value === "soonest")}>
            <option value="soonest">Closing soonest</option>
            <option value="latest">Closing latest</option>
          </NativeSelect>
        </>
      }
    >
      {demo && <p className="text-sm text-muted-foreground">Sample positions. Changes reset on reload.</p>}
      {!demo && positions.some((row) => row.applicantCount === null) && (
        <p className="text-sm text-muted-foreground">Applicant counts and filters are available only for departments you can review.</p>
      )}
      {saving && <p role="status">Saving position…</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
      <div id="new-position" hidden={!canCreate || !showCreate}>
        {canCreate && showCreate && (
          <form
            aria-labelledby="new-position-heading"
            onSubmit={createPosition}
            className="rounded-2xl border border-[var(--recruitment-rule)] bg-[var(--recruitment-surface)] p-4 sm:p-6"
          >
            <h2 id="new-position-heading" className="reviewer-card-heading">New position</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 sm:gap-x-5">
              <label className={positionLabel}>
                Title
                <Input name="title" required className={positionInput} />
              </label>
              <label className={positionLabel}>
                Department
                <NativeSelect name="department" required containerClassName="block"
                  className="h-11 border-[var(--recruitment-border)] ps-4">
                  {editableDepartments.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                </NativeSelect>
              </label>
              {!demo && (
                <>
                  <label className={positionLabel}>
                    Summary
                    <Input name="summary" required className={positionInput} />
                  </label>
                  <label className={positionLabel}>
                    Application URL
                    <Input name="applicationUrl" type="url" placeholder="https://" required className={positionInput} />
                  </label>
                </>
              )}
              <label className={positionLabel + " sm:col-span-2"}>
                Description
                <Textarea name="description" required rows={3}
                  className={positionField + " min-h-24 resize-y rounded-xl py-3"} />
              </label>
            </div>
            <div className="mt-5 grid gap-4 border-t border-[var(--recruitment-rule)] pt-4 sm:grid-cols-2 sm:items-end sm:gap-x-5">
              <label className={positionLabel}>
                Close date
                <Input name="closesAt" type="date" min={minimumDate} required className={positionInput} />
              </label>
              <PillButton compact type="submit" disabled={saving} className="h-11 w-full justify-between bg-white ps-4 pe-2 sm:w-auto sm:justify-self-end">
                Create position
              </PillButton>
            </div>
          </form>
        )}
      </div>
      {!filtered.length && <p role="status" className="ui-section-copy">No positions match your filters.</p>}
      <LayoutGroup>
        {groups.map((group) => {
          const rows = filtered.filter((position) => groupFor(position) === group);
          if (!rows.length) return null;

          return (
            <motion.div key={group} layout={reduceMotion ? false : "position"} transition={{ layout: slide }}>
              <ReviewerTableGroup title={group} count={rows.length} itemName="positions" className="min-w-[40rem]">
                <thead>
                  <tr>
                    <th scope="col">Position</th>
                    <th scope="col">Applicants</th>
                    <th scope="col">Applications open</th>
                    <th scope="col">Close date</th>
                    <th scope="col">{demo ? "Review" : "Posting"}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ posting, applicantCount }) => {
                    const open = group === "Open" || group === "Scheduled to close";
                    const readOnly = !canEdit(posting.department.id);
                    const expired = Date.parse(posting.closesAt) <= now;
                    const statusLocked = readOnly || group === "Scheduled to open" || expired;
                    const icon = group === "Closed" ? "position-calendar-closed" :
                      group === "Scheduled to close" ? "position-calendar-scheduled" : "position-calendar";
                    const justMoved = lastToggle?.id === posting.id && lastToggle.wasOpen !== open;
                    return (
                      <motion.tr key={posting.id} layout={reduceMotion ? false : "position"}
                        layoutId={reduceMotion ? undefined : posting.id}
                        transition={{ layout: slide }}>
                        <td>
                          <p className="font-medium leading-6 wrap-anywhere">{posting.title}</p>
                          <p className="text-sm leading-5 text-muted-foreground">{posting.department.name} · Posted {formatDisplayDate(posting.opensAt)}</p>
                        </td>
                        <td className="leading-5 text-secondary tabular-nums">{applicantCount ?? "—"}</td>
                        <td>
                          <button type="button" role="switch" disabled={statusLocked} aria-busy={saving || undefined} aria-checked={open} aria-label={"Applications open for " + posting.title}
                            ref={(element) => {
                              if (element) switches.current.set(posting.id, element);
                              else switches.current.delete(posting.id);
                            }}
                            onClick={(event) => togglePosting(posting, open, event.currentTarget)}
                            className="ui-focus group flex min-h-9 cursor-pointer items-center gap-2 rounded-full text-sm disabled:cursor-default disabled:opacity-50">
                            <motion.span
                              aria-hidden="true"
                              initial={justMoved && !reduceMotion ? { backgroundColor: open ? "var(--recruitment-rule)" : "var(--secondary)" } : false}
                              animate={{ backgroundColor: open ? "var(--secondary)" : "var(--recruitment-rule)" }}
                              transition={reduceMotion ? { duration: 0 } : slide}
                              className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full group-hover:brightness-95"
                            >
                              <motion.span
                                initial={justMoved && !reduceMotion ? { x: open ? 0 : 20 } : false}
                                animate={{ x: open ? 20 : 0 }}
                                transition={reduceMotion ? { duration: 0 } : slide}
                                className="absolute left-0.5 size-5 rounded-full bg-white shadow-sm"
                              />
                            </motion.span>
                            {open ? "Open" : "Closed"}
                          </button>
                        </td>
                        <td>
                          <div className="inline-flex max-w-full items-center gap-2 rounded-full bg-[var(--accent)] px-3 align-middle">
                            <Image src={"/recruitment/" + icon + ".svg"} width={16} height={16} alt="" />
                            <input type="date" disabled={readOnly || saving} aria-label={"Close date for " + posting.title}
                              value={new Date(posting.closesAt).toISOString().slice(0, 10)} min={minimumDate}
                              onChange={(event) => {
                                if (!event.target.value || !event.target.validity.valid) return;
                                const closesAt = closeTimestamp(event.target.value);
                                // Extending an expired deadline must not silently reopen the job.
                                const patch: Changes = expired ? { closesAt, status: PostingStatus.Closed } : { closesAt };
                                void updatePositions(posting.department.id, () => onChange(posting.id, patch));
                              }}
                              className="ui-focus min-w-28 bg-transparent py-2 text-sm" />
                          </div>
                        </td>
                        <td>
                          {demo ? (
                            <ReviewerTableLink
                              href={"/applicants?" + new URLSearchParams({ reviewer: demo.reviewerId, posting: posting.id, demo: "1" })}
                              label={"View applicants for " + posting.title}
                            />
                          ) : open ? (
                            <ReviewerTableLink href={"/apply?posting=" + posting.id} label={"View posting for " + posting.title} />
                          ) : "—"}
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </ReviewerTableGroup>
            </motion.div>
          );
        })}
      </LayoutGroup>
    </ReviewerWorkspace>
  );
}
