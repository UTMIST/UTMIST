"use client";

import Link from "next/link";
import { useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { Eye, Pencil, Plus } from "lucide-react";
import { IconButton, Input, NativeSelect, PillButton, Switch, Textarea } from "@/shared/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/client";
import {
  PostingStatus,
  recruitmentId,
  type ApplicationQuestion,
  type DepartmentId,
  type DepartmentSummary,
  type Posting,
  type PostingId,
} from "@/features/recruitment/types";
import {
  ReviewerFilters,
  ReviewerWorkspace,
  reviewerFilterGroup as borderedGroup,
  reviewerFilterSelect as control,
  reviewerOutlineControl,
} from "./ReviewerWorkspace";
import { ReviewerTableGroup } from "./ReviewerTableGroup";
import { ReviewerPagination } from "./ReviewerPagination";
import { formatDisplayDate } from "../candidate/candidate-form-utils";
const openStatuses = ["Open", "Scheduled to close", "Scheduled to open"] as const;
const openSections = ["Open", "Scheduled to open"] as const;
const positionTabs = ["Open", "Closed"] as const;
type PositionTab = (typeof positionTabs)[number];
type PositionGroup = (typeof openStatuses)[number] | "Closed";
const groupHeadings: Record<(typeof openSections)[number] | "Closed", string> = {
  Open: "Open",
  "Scheduled to open": "Scheduled to Open",
  Closed: "Closed",
};
const day = 24 * 60 * 60 * 1000;
const positionsPerPage = 25;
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

type Position = Pick<Posting, "id" | "title" | "department" | "opensAt" | "closesAt" | "status" | "applicationPath">;
type PostingDetails = Pick<Posting, "summary" | "description" | "applicationUrl" | "questions" | "resumeRequired"> & { questionsLocked: boolean };
type Changes = Partial<Pick<Posting, "title" | "summary" | "description" | "questions" | "closesAt" | "status" | "resumeRequired">> & { applicationUrl?: string };
export type PositionRow = { posting: Position; applicantCount: number | null; details?: PostingDetails };

function positionGroup(posting: Position, now: number): PositionGroup {
  const closesAt = Date.parse(posting.closesAt);
  if (posting.status !== PostingStatus.Open || closesAt <= now) return "Closed";
  if (Date.parse(posting.opensAt) > now) return "Scheduled to open";
  return closesAt - now <= 30 * day ? "Scheduled to close" : "Open";
}

function PostingStatusControl({ title, status, disabled, hint, onSelect }: {
  title: string;
  status: PositionTab | "Scheduled";
  disabled: boolean;
  hint?: string;
  onSelect: (next: PositionTab, trigger: HTMLButtonElement | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <Select value={status} open={open} onOpenChange={setOpen} disabled={disabled}
      onValueChange={(next) => {
        // Typeahead on the closed trigger also changes the value; only commit a choice made in the open picker.
        if (open && next !== status && (next === "Open" || next === "Closed")) onSelect(next, trigger.current);
      }}>
      <SelectTrigger ref={trigger} aria-label={`Status for ${title}`} title={hint}
        className={`ui-focus h-9 cursor-pointer gap-2 rounded-full ps-3 pe-3 text-primary shadow-none ${reviewerOutlineControl} focus:ring-0 disabled:cursor-default disabled:border-border disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100 disabled:hover:border-border disabled:hover:bg-muted [&>svg]:text-muted-foreground [&>svg]:opacity-100 disabled:[&>svg]:opacity-50`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start" className="rounded-xl border-[var(--border-brand)] bg-white text-primary">
        <SelectItem value="Open">Open</SelectItem>
        <SelectItem value="Closed">Closed</SelectItem>
        {status === "Scheduled" && <SelectItem value="Scheduled">Scheduled</SelectItem>}
      </SelectContent>
    </Select>
  );
}

function toggle<Value>(values: Value[], value: Value) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function closeTimestamp(date: string) {
  return date + "T23:59:59.999Z";
}

function readQuestions(fields: FormData): ApplicationQuestion[] {
  const prompts = fields.getAll("prompt");
  return fields.getAll("questionId").map((id, index) => ({
    id: recruitmentId("question", String(id)),
    prompt: String(prompts[index]).trim(),
    required: fields.has("required-" + index),
  }));
}

interface CreatePosition {
  departmentId: DepartmentId;
  title: string;
  summary: string;
  description: string;
  applicationUrl: string | null;
  resumeRequired?: boolean;
  questions?: { id: string; prompt: string; required: boolean }[];
  closesAt: string;
}

interface WorkspaceProps {
  now: number;
  departments: readonly DepartmentSummary[];
  positions: readonly PositionRow[];
  editableDepartmentIds: readonly DepartmentId[];
  onCreate: (fields: CreatePosition) => Promise<void>;
  onChange: (id: PostingId, patch: Changes) => Promise<void>;
}

export function PositionsWorkspace({
  now, departments, positions, editableDepartmentIds, onCreate, onChange,
}: WorkspaceProps) {
  const minimumDate = new Date(now).toISOString().slice(0, 10);
  const groupFor = (row: PositionRow) => positionGroup(row.posting, now);
  const tabsId = useId();
  const tabList = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<PositionTab>("Open");
  const [requestedPage, setRequestedPage] = useState(1);
  const [statusNotice, setStatusNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [closingFirst, setClosingFirst] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editBaseline, setEditBaseline] = useState<{ posting: Position; details: PostingDetails }>();
  const [error, setError] = useState("");
  const reduceMotion = useReducedMotion();
  const editTrigger = useRef<HTMLButtonElement>(null);
  const editTitle = useRef<HTMLInputElement>(null);
  const editableDepartments = departments.filter(({ id }) => editableDepartmentIds.includes(id));
  const canCreate = editableDepartments.length > 0;
  const editingId = editBaseline?.posting.id;
  const editing = positions.find(({ posting }) => posting.id === editingId);
  const editDetails = editing?.details;

  const filtered = positions.filter(({ posting, applicantCount }) =>
    (!filters.department || posting.department.id === filters.department) &&
    (!filters.position || posting.id === filters.position) &&
    (!filters.groups.length || groupFor({ posting, applicantCount }) === "Closed" ||
      filters.groups.includes(groupFor({ posting, applicantCount }))) &&
    (!filters.applicants.length || (applicantCount !== null && filters.applicants.includes(applicantCount > 0))) &&
    (!filters.window || (Date.parse(posting.closesAt) > now && Date.parse(posting.closesAt) - now <= Number(filters.window) * day)),
  ).sort((left, right) => {
    const difference = Date.parse(left.posting.closesAt) - Date.parse(right.posting.closesAt);
    return closingFirst ? difference : -difference;
  });
  function sectionFor(row: PositionRow) {
    const group = groupFor(row);
    return group === "Scheduled to close" ? "Open" : group;
  }
  const rowsByGroup = Object.groupBy(filtered, sectionFor);
  const closedCount = rowsByGroup.Closed?.length ?? 0;
  const tabCounts = { Open: filtered.length - closedCount, Closed: closedCount };
  const visibleGroups = activeTab === "Open" ? openSections : ["Closed"] as const;
  const pages = Math.max(1, Math.ceil(tabCounts[activeTab] / positionsPerPage));
  const page = Math.min(requestedPage, pages);
  const pageStart = (page - 1) * positionsPerPage;
  const pageRows = visibleGroups.flatMap((group) => rowsByGroup[group] ?? [])
    .slice(pageStart, pageStart + positionsPerPage);
  const pageGroups = Object.groupBy(pageRows, sectionFor);
  const scheduled = filtered.filter((row) => groupFor(row) === "Scheduled to close").length;
  const total = filtered.reduce((count, position) => count + (position.applicantCount ?? 0), 0);

  function clearFilters() {
    setDraft(emptyFilters);
    setFilters(emptyFilters);
    setRequestedPage(1);
  }

  function canEdit(departmentId: DepartmentId) {
    return editableDepartments.some(({ id }) => id === departmentId);
  }

  async function updatePositions(
    departmentId: DepartmentId,
    update: () => Promise<void>,
    onSuccess?: () => void,
  ) {
    if (saving || !canEdit(departmentId)) return;
    setError("");
    try {
      setSaving(true);
      await update();
      onSuccess?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save the position.");
    } finally {
      setSaving(false);
    }
  }

  useLayoutEffect(() => {
    if (editingId) {
      editTitle.current?.focus();
    } else {
      editTrigger.current?.focus();
      editTrigger.current = null;
    }
  }, [editingId]);

  function selectTab(tab: PositionTab) {
    if (tab === activeTab) return;
    setActiveTab(tab);
    setRequestedPage(1);
    setStatusNotice("");
    editTrigger.current = null;
    setEditBaseline(undefined);
  }

  function handleTabKey(event: KeyboardEvent<HTMLButtonElement>, tab: PositionTab) {
    const otherTab = tab === "Open" ? "Closed" : "Open";
    const next = event.key === "Home" ? "Open" : event.key === "End" ? "Closed"
      : event.key === "ArrowLeft" || event.key === "ArrowRight" ? otherTab : undefined;
    if (!next) return;
    event.preventDefault();
    selectTab(next);
    tabList.current?.querySelector<HTMLButtonElement>(`[data-position-tab="${next}"]`)?.focus();
  }

  function changePostingStatus(posting: Position, destination: PositionTab, control: HTMLElement | null) {
    const status = destination === "Open" ? PostingStatus.Open : PostingStatus.Closed;
    setStatusNotice("");
    void updatePositions(posting.department.id, () => onChange(posting.id, { status }), () => {
      if (editingId === posting.id) {
        editTrigger.current = null;
        setEditBaseline(undefined);
      }
      setStatusNotice(`${posting.title} moved to ${destination}.`);
      if (document.activeElement === control || document.activeElement === document.body) {
        tabList.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
      }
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
      summary: String(fields.get("summary")),
      ...(fields.has("external") ? { applicationUrl: String(fields.get("applicationUrl")) } : {
        applicationUrl: null,
        resumeRequired: fields.get("resumeRequired") === "required",
        questions: readQuestions(fields),
      }),
      closesAt: closeTimestamp(String(fields.get("closesAt"))),
    }), () => {
      setShowCreate(false);
      setActiveTab("Open");
      setStatusNotice("");
      clearFilters();
    });
  }

  function closeEditor() {
    setEditBaseline(undefined);
    setError("");
  }

  function editPosition(event: FormEvent<HTMLFormElement>, posting: Position, details: PostingDetails) {
    event.preventDefault();
    if (!editBaseline) return;
    const fields = new FormData(event.currentTarget);
    const patch: Changes = {};
    for (const field of ["title", "summary", "description", "applicationUrl"] as const) {
      const value = fields.get(field);
      const saved = field === "title" ? editBaseline.posting.title : editBaseline.details[field];
      if (typeof value === "string" && value.trim() !== saved?.trim()) patch[field] = value.trim();
    }
    const resumeRequirement = fields.get("resumeRequired");
    if (resumeRequirement !== null) {
      const resumeRequired = resumeRequirement === "required";
      if (resumeRequired !== Boolean(editBaseline.details.resumeRequired)) patch.resumeRequired = resumeRequired;
    }
    if (details.applicationUrl === null && !details.questionsLocked) {
      const questions = readQuestions(fields);
      const savedQuestions = editBaseline.details.questions;
      if (questions.length !== savedQuestions.length || questions.some((question, index) => {
        const saved = savedQuestions[index];
        return question.id !== saved.id || question.prompt !== saved.prompt.trim() || question.required !== saved.required;
      })) patch.questions = questions;
    }
    if (!Object.keys(patch).length) {
      closeEditor();
      return;
    }
    void updatePositions(posting.department.id, () => onChange(posting.id, patch), closeEditor);
  }

  return (
    <ReviewerWorkspace
      current="positions"
      title="Job Openings"
      summaryLabel="Position summary"
      metrics={[
        { label: "Total applicants", value: filtered.some((row) => row.applicantCount === null) ? "—" : total },
        { label: "Open positions", value: rowsByGroup.Open?.length ?? 0 },
        { label: "Scheduled to close", value: scheduled },
      ]}
      sidebar={
        <ReviewerFilters
          onApply={() => { setFilters(draft); setRequestedPage(1); }}
          onReset={clearFilters}
        >
          <div className={borderedGroup}>
            <h3>Department and Position</h3>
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
          {activeTab === "Open" && (
            <div role="group" aria-labelledby="position-status-filter" className={borderedGroup}>
              <h3 id="position-status-filter">Open Position Status</h3>
              {openStatuses.map((group) => (
                <label key={group} className="flex items-center gap-2.5 leading-[22px]">
                  <input type="checkbox" className="size-[18px] accent-[var(--recruitment-blue)]" checked={draft.groups.includes(group)}
                    onChange={() => setDraft({ ...draft, groups: toggle(draft.groups, group) })} />
                  {group}
                </label>
              ))}
            </div>
          )}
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
            Due within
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
            className={showCreate
              ? "h-10 py-0 ps-4 pe-4"
              : "h-10 py-0 [&>span]:size-8"}
            disabled={!canCreate || saving}
            aria-expanded={canCreate && showCreate}
            aria-controls="new-position"
            onClick={() => { setError(""); editTrigger.current = null; setEditBaseline(undefined); setShowCreate(!showCreate); }}>
            {showCreate ? "Cancel new position" : "New position"}
          </PillButton>
          <NativeSelect aria-label="Sort by close date" value={closingFirst ? "soonest" : "latest"}
            className={`${reviewerOutlineControl} ps-5`}
            onChange={(event) => { setClosingFirst(event.target.value === "soonest"); setRequestedPage(1); }}>
            <option value="soonest">Closing soonest</option>
            <option value="latest">Closing latest</option>
          </NativeSelect>
        </>
      }
    >
      <div ref={tabList} role="tablist" aria-label="Position status" className="flex gap-7 border-b border-[var(--recruitment-rule)]">
        {positionTabs.map((tab) => (
          <button
            key={tab}
            id={`${tabsId}-${tab}`}
            data-position-tab={tab}
            type="button"
            role="tab"
            aria-selected={tab === activeTab}
            aria-controls={`${tabsId}-panel`}
            tabIndex={tab === activeTab ? 0 : -1}
            onClick={() => selectTab(tab)}
            onKeyDown={(event) => handleTabKey(event, tab)}
            className="ui-focus -mb-px flex min-h-11 items-center gap-2 border-b-2 border-transparent px-1 text-sm font-medium text-muted-foreground aria-selected:border-secondary aria-selected:text-secondary"
          >
            {tab}<span className="tabular-nums">{tabCounts[tab]}</span>
          </button>
        ))}
      </div>
      {positions.some((row) => row.applicantCount === null) && (
        <p className="text-sm text-muted-foreground">Applicant counts and filters are available only for departments you can review.</p>
      )}
      {saving && <p role="status">Saving position…</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
      <p aria-live="polite" className="sr-only">{statusNotice}</p>
      <div id="new-position" hidden={!canCreate || !showCreate}>
        {canCreate && showCreate && (
          <form
            aria-labelledby="new-position-heading"
            onSubmit={createPosition}
            className="rounded-2xl border border-[var(--recruitment-rule)] bg-[var(--recruitment-surface)] p-4 sm:p-6"
          >
            <h2 id="new-position-heading" className="reviewer-card-heading">New Position</h2>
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
              <label className={positionLabel}>
                Summary
                <Input name="summary" required className={positionInput} />
              </label>
              <ApplicationFields />
              <label className={positionLabel + " sm:col-span-2"}>
                Description
                <Textarea name="description" required rows={3}
                  className={positionField + " min-h-24 resize-y rounded-xl py-3"} />
              </label>
            </div>
            <div className="mt-5 grid gap-4 border-t border-[var(--recruitment-rule)] pt-4 sm:grid-cols-2 sm:items-end sm:gap-x-5">
              <label className={positionLabel}>
                Close date (UTC)
                <Input name="closesAt" type="date" min={minimumDate} required className={positionInput} />
              </label>
              <PillButton compact type="submit" disabled={saving} className="h-11 w-full justify-between bg-white ps-4 pe-2 sm:w-auto sm:justify-self-end">
                Create position
              </PillButton>
            </div>
          </form>
        )}
      </div>
      {editing && editDetails && canEdit(editing.posting.department.id) && (
        <form key={editing.posting.id} id="edit-position" aria-labelledby="edit-position-heading"
          onSubmit={(event) => editPosition(event, editing.posting, editDetails)}
          className="rounded-2xl border border-[var(--recruitment-rule)] bg-[var(--recruitment-surface)] p-4 sm:p-6">
          <h2 id="edit-position-heading" className="reviewer-card-heading">Edit Position</h2>
          <fieldset disabled={saving} className="mt-5 grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-x-5">
            <label className={positionLabel}>
              Title
              <Input ref={editTitle} name="title" required defaultValue={editing.posting.title} className={positionInput} />
            </label>
            <label className={positionLabel}>
              Summary
              <Input name="summary" required defaultValue={editDetails.summary} className={positionInput} />
            </label>
            <label className={positionLabel + " sm:col-span-2"}>
              Description
              <Textarea name="description" required rows={3} defaultValue={editDetails.description}
                className={positionField + " min-h-24 resize-y rounded-xl py-3"} />
            </label>
            {editDetails.applicationUrl === null ? (
              <>
                <ResumeRequirementField required={editDetails.resumeRequired} />
                <fieldset disabled={editDetails.questionsLocked} className="space-y-3 sm:col-span-2">
                  <legend className="font-medium">Application Questions</legend>
                  {editDetails.questionsLocked && <p className="text-sm">Questions are locked after applications arrive.</p>}
                  <QuestionFields key={String(editDetails.questionsLocked)}
                    initialQuestions={editDetails.questions} locked={editDetails.questionsLocked} />
                </fieldset>
              </>
            ) : (
              <label className={positionLabel + " sm:col-span-2"}>
                Application URL
                <Input name="applicationUrl" type="url" required defaultValue={editDetails.applicationUrl} className={positionInput} />
              </label>
            )}
          </fieldset>
          <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-[var(--recruitment-rule)] pt-4">
            <PillButton compact type="button" disabled={saving} className="bg-white" onClick={closeEditor}>Cancel</PillButton>
            <PillButton compact type="submit" disabled={saving} className="bg-white">Save changes</PillButton>
          </div>
        </form>
      )}
      <div id={`${tabsId}-panel`} role="tabpanel" aria-labelledby={`${tabsId}-${activeTab}`} tabIndex={0} className="ui-focus space-y-7">
        {!tabCounts[activeTab] && <p role="status" className="ui-section-copy">No {activeTab.toLowerCase()} positions match your filters.</p>}
        <LayoutGroup>
          {visibleGroups.map((group) => {
            const rows = pageGroups[group];
            if (!rows?.length) return null;

            return (
              <motion.div key={group} layout={reduceMotion ? false : "position"} transition={{ layout: slide }}>
                <ReviewerTableGroup title={groupHeadings[group]} count={rowsByGroup[group]?.length ?? 0} itemName="positions">
                  <thead>
                    <tr>
                      <th scope="col">Position</th>
                      <th scope="col">Applicants</th>
                      <th scope="col">Status</th>
                      <th scope="col">Close Date (UTC)</th>
                      <th scope="col">Posting</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map(({ posting, applicantCount, details }) => {
                      const open = group === "Open";
                      const readOnly = !canEdit(posting.department.id);
                      const expired = Date.parse(posting.closesAt) <= now;
                      const statusLocked = readOnly || group === "Scheduled to open" || expired;
                      const status = group === "Scheduled to open" ? "Scheduled" : group === "Closed" ? "Closed" : "Open";
                      return (
                        <motion.tr key={posting.id} layout={reduceMotion ? false : "position"}
                          layoutId={reduceMotion ? undefined : posting.id}
                          transition={{ layout: slide }}>
                          <td>
                            <p className="font-medium leading-6 wrap-anywhere">{posting.title}</p>
                            <p className="text-sm leading-5 text-muted-foreground">{posting.department.name} · Posted {formatDisplayDate(posting.opensAt)}</p>
                          </td>
                          <td className="reviewer-row-details-end leading-5 text-secondary tabular-nums">
                            {applicantCount && posting.applicationPath ? (
                              <Link className="ui-focus underline" href={"/applicants?posting=" + encodeURIComponent(posting.applicationPath)}
                                aria-label={"View applicants for " + posting.title}>{applicantCount}</Link>
                            ) : applicantCount ?? "—"}
                            {applicantCount !== null && (
                              <span className="text-sm text-muted-foreground min-[1180px]:hidden">
                                {applicantCount === 1 ? " applicant" : " applicants"}
                              </span>
                            )}
                          </td>
                          <td className="reviewer-position-switch">
                            <PostingStatusControl title={posting.title} status={status}
                              disabled={statusLocked || saving}
                              hint={expired && !readOnly ? "Extend the due date before reopening" : undefined}
                              onSelect={(next, trigger) => changePostingStatus(posting, next, trigger)} />
                          </td>
                          <td>
                            <input type="date" disabled={readOnly || saving} aria-label={"Close date for " + posting.title}
                              value={new Date(posting.closesAt).toISOString().slice(0, 10)} min={minimumDate}
                              onChange={(event) => {
                                if (!event.target.value || !event.target.validity.valid) return;
                                const closesAt = closeTimestamp(event.target.value);
                                // Extending an expired deadline must not silently reopen the job.
                                const patch: Changes = expired ? { closesAt, status: PostingStatus.Closed } : { closesAt };
                                void updatePositions(posting.department.id, () => onChange(posting.id, patch));
                              }}
                              className={`ui-focus h-9 max-w-full min-w-0 rounded-full border ps-3 pe-2 align-middle ${reviewerOutlineControl}`} />
                          </td>
                          <td className="reviewer-row-review">
                            <div className="flex items-center justify-center gap-2">
                              {open && posting.applicationPath && (
                                <IconButton asChild aria-label={"View posting for " + posting.title}>
                                  <Link href={"/apply/" + posting.applicationPath}
                                    title="View posting">
                                    <Eye aria-hidden="true" />
                                  </Link>
                                </IconButton>
                              )}
                              {!readOnly && details && (
                                <IconButton type="button" disabled={saving} aria-label={"Edit posting for " + posting.title}
                                  title="Edit posting"
                                  aria-expanded={editingId === posting.id}
                                  aria-controls={editingId === posting.id ? "edit-position" : undefined}
                                  onClick={(event) => {
                                    if (editingId === posting.id) {
                                      closeEditor();
                                      return;
                                    }
                                    editTrigger.current = event.currentTarget;
                                    setError("");
                                    setShowCreate(false);
                                    setEditBaseline({ posting, details });
                                  }}>
                                  <Pencil aria-hidden="true" />
                                </IconButton>
                              )}
                              {!open && (readOnly || !details) && "—"}
                            </div>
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
        <ReviewerPagination label="Position pages" page={page} pages={pages}
          onPageChange={(nextPage) => {
            editTrigger.current = null;
            setEditBaseline(undefined);
            setRequestedPage(nextPage);
          }} />
      </div>
    </ReviewerWorkspace>
  );
}

function ApplicationFields() {
  const [external, setExternal] = useState(false);
  return (
    <>
      <Switch name="external" checked={external} className="sm:col-span-2"
        onChange={(event) => setExternal(event.currentTarget.checked)}>
        Use an external application form
      </Switch>
      <fieldset hidden={!external} disabled={!external} className="reviewer-application-fields sm:col-span-2">
        <label className={positionLabel}>
          Application URL
          <Input name="applicationUrl" type="url" placeholder="https://" required className={positionInput} />
        </label>
      </fieldset>
      <fieldset hidden={external} disabled={external} className="reviewer-application-fields space-y-3 sm:col-span-2">
        <legend className="font-medium">Apply on UTMIST</legend>
        <ResumeRequirementField />
        <QuestionFields />
      </fieldset>
    </>
  );
}

function ResumeRequirementField({ required = false }: { required?: boolean }) {
  return (
    <label className={positionLabel}>
      Resume
      <NativeSelect name="resumeRequired" defaultValue={required ? "required" : "optional"}
        containerClassName="block" className="h-11 border-[var(--recruitment-border)] ps-4">
        <option value="optional">Optional</option>
        <option value="required">Required</option>
      </NativeSelect>
    </label>
  );
}

function QuestionFields({ initialQuestions = [], locked = false }: {
  initialQuestions?: readonly ApplicationQuestion[];
  locked?: boolean;
}) {
  const [questions, setQuestions] = useState(() => [...initialQuestions]);
  return (
    <>
      {questions.map(({ id, prompt, required }, index) => (
        <div key={id} className="space-y-2">
          <input type="hidden" name="questionId" value={id} />
          <label className={positionLabel}>
            Question {index + 1}
            <Input name="prompt" defaultValue={prompt} required maxLength={500} className={positionInput} />
          </label>
          <div className="flex items-center justify-between gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name={"required-" + index} defaultChecked={required}
                className="size-4 accent-[var(--recruitment-blue)]" /> Required
            </label>
            {!locked && (
              <button type="button" className="ui-focus text-secondary underline"
                onClick={() => setQuestions(questions.filter(question => question.id !== id))}>
                Remove question {index + 1}
              </button>
            )}
          </div>
        </div>
      ))}
      {!locked && (
        <PillButton compact type="button" disabled={questions.length >= 20}
          onClick={() => setQuestions([...questions, {
            id: recruitmentId("question", crypto.randomUUID()), prompt: "", required: true,
          }])}>
          Add question
        </PillButton>
      )}
    </>
  );
}
