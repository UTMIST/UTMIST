"use client";

import { useState } from "react";

import PositionList from "@/features/careers/components/position-list";
import type { CareerListing } from "@/features/careers/lib/careers-page";
import { NativeSelect, PillButton } from "@/shared/ui";

const emptyFilters = { department: "", title: "" };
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
    <div className="mt-7">
      <form
        aria-label="Filter and sort positions"
        className="grid min-w-0 items-end gap-4 rounded-xl bg-[var(--accent)] p-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1.2fr)_auto]"
        onSubmit={(event) => { event.preventDefault(); setFilters(draft); }}
      >
        <label className="block min-w-0 text-sm font-medium">
          <span className="block ps-3">Department</span>
          <NativeSelect containerClassName="mt-1 block" className={filterSelect} value={draft.department}
            onChange={(event) => setDraft({ department: event.target.value, title: "" })}>
            <option value="">Any department</option>
            {departments.map((department) => <option key={department} value={department}>{department}</option>)}
          </NativeSelect>
        </label>
        <label className="block min-w-0 text-sm font-medium">
          <span className="block ps-3">Position</span>
          <NativeSelect containerClassName="mt-1 block" className={filterSelect} value={draft.title}
            onChange={(event) => setDraft({ ...draft, title: event.target.value })}>
            <option value="">Any position</option>
            {titles.map((title) => <option key={title} value={title}>{title}</option>)}
          </NativeSelect>
        </label>
        <label className="block min-w-0 text-sm font-medium">
          <span className="block ps-3">Sort positions</span>
          <NativeSelect containerClassName="mt-1 block" className={filterSelect} value={sort}
            onChange={(event) => setSort(event.target.value as SortOrder)}>
            {sortOptions.map((option) => <option key={option} value={option}>{sortLabels[option]}</option>)}
          </NativeSelect>
        </label>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:col-span-3 md:justify-end lg:col-span-1">
          <PillButton compact type="submit" className="h-10">Apply filters</PillButton>
          <button type="button" onClick={clearFilters} className="ui-focus text-sm font-medium text-secondary hover:underline">
            Clear all
          </button>
        </div>
      </form>

      <p role="status" className="mt-5 text-sm text-muted-foreground">
        {visiblePositions.length} {visiblePositions.length === 1 ? "position" : "positions"}
      </p>
      {visiblePositions.length > 0
        ? <PositionList positions={visiblePositions} recruitment={recruitment} className="mt-4" />
        : <p className="mt-4 text-muted-foreground">No open positions match these filters.</p>}
    </div>
  );
}
