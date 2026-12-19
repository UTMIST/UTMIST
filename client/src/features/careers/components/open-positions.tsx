"use client";

import { useId, useState } from "react";

import PositionList from "@/features/careers/components/position-list";
import type { CareerListing } from "@/features/careers/lib/careers-page";
import { NativeSelect, PillButton } from "@/shared/ui";

const emptyFilters = { department: "", title: "" };
const filterGroup = "space-y-2 border-t border-[var(--border-brand)] pt-3.5";
const filterSelect = "border-[var(--border-brand)] text-muted-foreground";
const sortLabels = {
  default: "Default order",
  dueDateAscending: "Due date (ascending)",
  dueDateDescending: "Due date (descending)",
  alphabetical: "Position name (A–Z)",
} as const;
type SortOrder = keyof typeof sortLabels;

function comparePositions(a: CareerListing, b: CareerListing, sort: SortOrder) {
  if (sort === "alphabetical") return a.title.localeCompare(b.title);
  if (sort === "default") return 0;
  if (!a.closesAt) return b.closesAt ? 1 : 0;
  if (!b.closesAt) return -1;
  const difference = Date.parse(a.closesAt) - Date.parse(b.closesAt);
  return sort === "dueDateAscending" ? difference : -difference;
}

export default function OpenPositions({ positions, recruitment }: {
  positions: CareerListing[];
  recruitment: boolean;
}) {
  const filterHeadingId = useId();
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const hasDeadlines = positions.some(({ closesAt }) => Boolean(closesAt));
  const deadlineFirst = recruitment && hasDeadlines;
  const [sort, setSort] = useState<SortOrder>(deadlineFirst ? "dueDateAscending" : "default");
  const sortOptions: SortOrder[] = deadlineFirst ? [] : ["default"];
  if (hasDeadlines) sortOptions.push("dueDateAscending", "dueDateDescending");
  sortOptions.push("alphabetical");

  const departments = [...new Set(positions.map(({ department }) => department))].sort();
  const titles = [...new Set(positions
    .filter(({ department }) => !draft.department || department === draft.department)
    .map(({ title }) => title))].sort();
  const visiblePositions = positions.filter(({ department, title }) =>
    (!filters.department || department === filters.department) &&
    (!filters.title || title === filters.title)
  ).sort((a, b) => comparePositions(a, b, sort));

  function clearFilters() {
    setDraft(emptyFilters);
    setFilters(emptyFilters);
  }

  return (
    <div className="mt-7 grid items-start gap-5 md:grid-cols-[14rem_minmax(0,1fr)] lg:grid-cols-[16rem_minmax(0,1fr)]">
      <form
        aria-labelledby={filterHeadingId}
        className="flex min-w-0 flex-col gap-3.5 rounded-xl bg-[var(--accent)] p-5"
        onSubmit={(event) => { event.preventDefault(); setFilters(draft); }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id={filterHeadingId} className="text-xl leading-tight font-semibold tracking-tight">Filter by</h3>
          <button type="button" onClick={clearFilters} className="ui-focus text-sm font-medium text-secondary hover:underline">
            Clear all
          </button>
        </div>
        <div className={filterGroup}>
          <label className="block font-medium">
            Department
            <NativeSelect containerClassName="mt-1 block" className={filterSelect} value={draft.department}
              onChange={(event) => setDraft({ department: event.target.value, title: "" })}>
              <option value="">Any department</option>
              {departments.map((department) => <option key={department} value={department}>{department}</option>)}
            </NativeSelect>
          </label>
          <label className="block font-medium">
            Position
            <NativeSelect containerClassName="mt-1 block" className={filterSelect} value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}>
              <option value="">Any position</option>
              {titles.map((title) => <option key={title} value={title}>{title}</option>)}
            </NativeSelect>
          </label>
        </div>
        <div className={filterGroup}>
          <PillButton compact type="submit" className="w-full justify-between">Apply filters</PillButton>
        </div>
      </form>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm text-muted-foreground">
            {visiblePositions.length} {visiblePositions.length === 1 ? "position" : "positions"}
          </p>
          <NativeSelect aria-label="Sort positions" value={sort}
            onChange={(event) => setSort(event.target.value as SortOrder)}
            className="bg-[var(--accent)] ps-5 text-sm font-medium">
            {sortOptions.map((option) => <option key={option} value={option}>{sortLabels[option]}</option>)}
          </NativeSelect>
        </div>
        {visiblePositions.length > 0
          ? <PositionList positions={visiblePositions} recruitment={recruitment} className="mt-4" />
          : <p className="mt-4 text-muted-foreground">No open positions match these filters.</p>}
      </div>
    </div>
  );
}
