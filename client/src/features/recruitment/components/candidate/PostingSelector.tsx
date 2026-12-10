"use client";

import React from "react";
import type { Posting, PostingId } from "@/features/recruitment/types";
import { formatDisplayDate } from "./candidate-form-utils";

interface PostingSelectorProps {
  postings: readonly Posting[];
  selectedPostingId: PostingId | null;
  appliedPostingIds: ReadonlySet<PostingId>;
  error?: string;
  onSelect: (postingId: PostingId) => void;
}

export function PostingSelector({
  postings,
  selectedPostingId,
  appliedPostingIds,
  error,
  onSelect,
}: PostingSelectorProps) {
  return (
    <section aria-labelledby="posting-selector-heading" className="space-y-4">
      <div>
        <h2
          id="posting-selector-heading"
          className="text-xl font-semibold text-gray-900"
        >
          1. Select an open posting
        </h2>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          Choose the role you are applying for. Application questions update to
          match the selected posting.
        </p>
      </div>

      {postings.length === 0 ? (
        <div
          role="status"
          className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--muted)] p-6 text-center text-sm text-[var(--muted-foreground)]"
        >
          There are no open postings accepting applications right now.
        </div>
      ) : (
        <div
          role="radiogroup"
          aria-labelledby="posting-selector-heading"
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
        >
          {postings.map((posting) => {
            const isSelected = posting.id === selectedPostingId;
            const hasApplied = appliedPostingIds.has(posting.id);

            return (
              <button
                key={posting.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => onSelect(posting.id)}
                className={`flex flex-col rounded-xl border p-5 text-left transition ${
                  isSelected
                    ? "border-[var(--secondary)] bg-[var(--accent)] ring-2 ring-[var(--secondary)]"
                    : "border-[var(--border)] bg-white hover:border-[var(--brand-soft)] hover:bg-[var(--muted)]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[var(--accent-foreground)] ring-1 ring-inset ring-[var(--border-brand)]">
                    {posting.department.name}
                  </span>
                  {hasApplied && (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                      Applied
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-lg font-semibold text-gray-900">
                  {posting.title}
                </h3>
                <p className="mt-1 text-sm text-gray-700">{posting.summary}</p>
                <p className="mt-2 text-xs text-[var(--muted-foreground)]">
                  Closes {formatDisplayDate(posting.closesAt)}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
